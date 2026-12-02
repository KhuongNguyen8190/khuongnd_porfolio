import {
  ACESFilmicToneMapping,
  MathUtils,
  PCFShadowMap,
  type PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  type ToneMapping,
  WebGLRenderer,
} from 'three';

/**
 * Shared single-WebGLRenderer engine for continuous scroll-scrubbed Three.js acts.
 *
 * - Maintains ONE lazy offscreen `WebGLRenderer` across the entire application so all
 *   chapters stay permanently mounted with zero WebGL context creation/destruction or
 *   shader-compile hitches.
 * - Each chapter `<canvas>` uses a fast GPU-accelerated 2D context (`alpha: false`) and
 *   receives a single GPU copy (`ctx2d.drawImage`) whenever its act is active or inside
 *   a cross-dissolve overlap window (`data-slide-active="1"`).
 */

let sharedCanvas: HTMLCanvasElement | null = null;
let sharedRenderer: WebGLRenderer | null = null;
let sharedWidth = 0;
let sharedHeight = 0;
let sharedDpr = 0;
let sharedIsSoftware = false;
let sharedContextLost = false;
const contextRestoreListeners = new Set<() => void>();

export function getSharedWebGLRenderer(): WebGLRenderer | null {
  if (sharedRenderer) {
    return sharedRenderer;
  }
  if (typeof document === 'undefined') {
    return null;
  }

  const offscreenCanvas = document.createElement('canvas');
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas: offscreenCanvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '')
      : '';
    sharedIsSoftware = /swiftshader|llvmpipe|software|microsoft basic render/i.test(rendererStr);
  } catch {
    sharedIsSoftware = false;
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = typeof window !== 'undefined' ? window.innerWidth >= 768 : true;
  renderer.shadowMap.type = PCFShadowMap;

  offscreenCanvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    sharedContextLost = true;
  });
  offscreenCanvas.addEventListener('webglcontextrestored', () => {
    sharedContextLost = false;
    sharedWidth = 0;
    sharedHeight = 0;
    sharedDpr = 0;
    contextRestoreListeners.forEach((listener) => {
      listener();
    });
  });

  sharedCanvas = offscreenCanvas;
  sharedRenderer = renderer;
  return sharedRenderer;
}

export function getSharedStageDpr(isMobile: boolean): number {
  getSharedWebGLRenderer();
  if (sharedIsSoftware) {
    return 1;
  }
  return Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
}

export function subscribeSharedContextRestore(listener: () => void): () => void {
  contextRestoreListeners.add(listener);
  return () => {
    contextRestoreListeners.delete(listener);
  };
}

export function isSlideHostActive(slideHost: HTMLElement | null): boolean {
  return Boolean(slideHost && slideHost.dataset.slideActive === '1');
}

export function compileStageOnSharedRenderer(
  scene: Scene,
  camera: PerspectiveCamera,
  toneMapping: ToneMapping,
  toneMappingExposure: number,
  _shadowsEnabled: boolean,
): void {
  const renderer = getSharedWebGLRenderer();
  if (!renderer || sharedContextLost) return;

  renderer.outputColorSpace = SRGBColorSpace;
  if (renderer.toneMapping !== toneMapping) {
    renderer.toneMapping = toneMapping;
  }
  renderer.toneMappingExposure = toneMappingExposure;

  try {
    renderer.compile(scene, camera);
  } catch {
    // Non-fatal if scene compiles lazily on first render
  }
}

export interface SharedStageBlitParams {
  ctx2d: CanvasRenderingContext2D;
  targetCanvas: HTMLCanvasElement;
  scene: Scene;
  camera: PerspectiveCamera;
  width: number;
  height: number;
  dpr: number;
  toneMapping: ToneMapping;
  toneMappingExposure: number;
  shadowsEnabled: boolean;
}

export function renderSharedStageFrame({
  ctx2d,
  targetCanvas,
  scene,
  camera,
  width,
  height,
  dpr,
  toneMapping,
  toneMappingExposure,
}: SharedStageBlitParams): void {
  const renderer = getSharedWebGLRenderer();
  if (!renderer || !sharedCanvas || sharedContextLost) return;

  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);

  if (sharedWidth !== safeW || sharedHeight !== safeH || sharedDpr !== dpr) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(safeW, safeH, false);
    sharedWidth = safeW;
    sharedHeight = safeH;
    sharedDpr = dpr;
  }

  renderer.outputColorSpace = SRGBColorSpace;
  if (renderer.toneMapping !== toneMapping) {
    renderer.toneMapping = toneMapping;
  }
  renderer.toneMappingExposure = toneMappingExposure;

  renderer.render(scene, camera);

  const srcW = sharedCanvas.width;
  const srcH = sharedCanvas.height;
  if (srcW > 0 && srcH > 0) {
    if (targetCanvas.width !== srcW || targetCanvas.height !== srcH) {
      targetCanvas.width = srcW;
      targetCanvas.height = srcH;
    }
    ctx2d.drawImage(sharedCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
  }
}

export interface PinnedStageFrame {
  /** Smoothed scroll progress (0 → 1). */
  progress: number;
  /** Raw scroll progress (0 → 1). */
  rawProgress: number;
  /** Seconds since previous frame (clamped). */
  delta: number;
  /** Seconds since mount (0 when reduced motion). */
  elapsed: number;
  width: number;
  height: number;
}

export interface PinnedStageScene {
  scene: Scene;
  camera: PerspectiveCamera;
  update: (frame: PinnedStageFrame) => void;
  resize?: (width: number, height: number) => void;
  dispose: () => void;
}

export interface PinnedStageContext {
  renderer: WebGLRenderer;
  isMobile: boolean;
}

export interface MountPinnedStageOptions {
  canvas: HTMLCanvasElement;
  section: HTMLElement;
  create: (ctx: PinnedStageContext) => PinnedStageScene;
  /** Damping rate (higher = snappier). */
  smoothing?: number;
  shadows?: boolean;
  onProgress?: (progress: number) => void;
}

export function computePinnedProgress(section: HTMLElement): number {
  const slideHost = section.closest<HTMLElement>('[data-slide-progress]');
  if (slideHost) {
    const raw = Number.parseFloat(slideHost.dataset.slideProgress ?? '0');
    return MathUtils.clamp(Number.isFinite(raw) ? raw : 0, 0, 1);
  }
  const rect = section.getBoundingClientRect();
  const travel = Math.max(1, rect.height - window.innerHeight);
  return MathUtils.clamp(-rect.top / travel, 0, 1);
}

let warmStaggerCounter = 0;

export function mountPinnedStage({
  canvas,
  section,
  create,
  smoothing = 9,
  shadows = false,
  onProgress,
}: MountPinnedStageOptions): () => void {
  const ctx2d = canvas.getContext('2d', { alpha: false });
  const renderer = getSharedWebGLRenderer();
  if (!ctx2d || !renderer) {
    return () => {};
  }

  const isMobile = window.innerWidth < 768;
  const stageShadowsEnabled = Boolean(shadows && !isMobile);

  // Set baseline defaults before stage.create() so scenes that customize toneMappingExposure keep their exact values
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const stage = create({ renderer, isMobile });
  const stageToneMapping = renderer.toneMapping;
  const stageToneMappingExposure = renderer.toneMappingExposure;

  let width = 1;
  let height = 1;
  let dpr = 1;
  let stageReady = false;
  let visible = false;

  const blitCurrentScene = () => {
    renderSharedStageFrame({
      ctx2d,
      targetCanvas: canvas,
      scene: stage.scene,
      camera: stage.camera,
      width,
      height,
      dpr,
      toneMapping: stageToneMapping,
      toneMappingExposure: stageToneMappingExposure,
      shadowsEnabled: stageShadowsEnabled,
    });
  };

  const resize = () => {
    width = Math.max(1, canvas.clientWidth || section.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || section.clientHeight || window.innerHeight);
    dpr = getSharedStageDpr(isMobile);

    const pixelW = Math.max(1, Math.floor(width * dpr));
    const pixelH = Math.max(1, Math.floor(height * dpr));
    const bufferReset = canvas.width !== pixelW || canvas.height !== pixelH;
    if (bufferReset) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }

    if (sharedWidth === 0 || sharedHeight === 0) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      sharedWidth = width;
      sharedHeight = height;
      sharedDpr = dpr;
    }

    stage.camera.aspect = width / height;
    stage.camera.updateProjectionMatrix();
    stage.resize?.(width, height);

    if (stageReady && bufferReset && !visible) {
      blitCurrentScene();
    }
  };
  resize();

  // Pre-warm initial scene shaders against the shared WebGLRenderer
  compileStageOnSharedRenderer(
    stage.scene,
    stage.camera,
    stageToneMapping,
    stageToneMappingExposure,
    stageShadowsEnabled,
  );

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(canvas);
  window.addEventListener('resize', resize, { passive: true });

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let rafId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let smoothed = computePinnedProgress(section);
  let needsSnap = true;

  const frame: PinnedStageFrame = {
    progress: smoothed,
    rawProgress: smoothed,
    delta: 0,
    elapsed: 0,
    width,
    height,
  };

  stageReady = true;

  const tick = (now: number) => {
    rafId = 0;
    if (!visible) return;

    const delta = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const reduced = reducedMotionQuery.matches;
    if (!reduced) elapsed += delta;

    const raw = computePinnedProgress(section);
    if (needsSnap || reduced) {
      smoothed = raw;
      needsSnap = false;
    } else {
      smoothed += (raw - smoothed) * (1 - Math.exp(-smoothing * delta));
      if (Math.abs(raw - smoothed) < 0.00008) smoothed = raw;
    }

    frame.progress = smoothed;
    frame.rawProgress = raw;
    frame.delta = delta;
    frame.elapsed = reduced ? 0 : elapsed;
    frame.width = width;
    frame.height = height;

    stage.update(frame);
    blitCurrentScene();
    onProgress?.(smoothed);

    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (rafId !== 0) return;
    lastTime = 0;
    rafId = window.requestAnimationFrame(tick);
  };
  const stop = () => {
    if (rafId !== 0) window.cancelAnimationFrame(rafId);
    rafId = 0;
  };

  const slideHost = section.closest<HTMLElement>('[data-slide-active]');
  const renderWarmFrame = () => {
    const raw = computePinnedProgress(section);
    smoothed = raw;
    needsSnap = false;
    frame.progress = smoothed;
    frame.rawProgress = raw;
    frame.delta = 1 / 60;
    frame.elapsed = reducedMotionQuery.matches ? 0 : elapsed;
    frame.width = width;
    frame.height = height;
    stage.update(frame);
    blitCurrentScene();
    onProgress?.(smoothed);
  };

  const isPreloaderDone = () =>
    typeof document !== 'undefined' && document.documentElement.dataset.preloaderDone === '1';

  const syncVisibility = (isIntersecting: boolean) => {
    const nowVisible = slideHost ? isSlideHostActive(slideHost) : isIntersecting;
    if (nowVisible) {
      if (!visible) {
        visible = true;
        needsSnap = true;
        renderWarmFrame();
      }
      // Pause continuous background rAF behind BootPreloader until Start completes, keeping a painted 2D frame ready
      if (isPreloaderDone() && !document.hidden) {
        start();
      } else {
        stop();
      }
    } else if (!nowVisible && visible) {
      visible = false;
      stop();
    }
  };

  // Pre-render 1 warm-up frame on mount + staggered post-GLB-cache-settle pass so every chapter's 2D canvas has a painted frame ready
  const warmDelayMs = 160 + (warmStaggerCounter % 6) * 220;
  warmStaggerCounter += 1;
  const warmRafId = window.requestAnimationFrame(() => {
    if (!visible) {
      renderWarmFrame();
    }
  });
  const warmPostLoadTimer = window.setTimeout(() => {
    compileStageOnSharedRenderer(
      stage.scene,
      stage.camera,
      stageToneMapping,
      stageToneMappingExposure,
      stageShadowsEnabled,
    );
    if (!visible) {
      renderWarmFrame();
    }
  }, warmDelayMs);

  let lastIntersecting = !slideHost;
  const intersection = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      lastIntersecting = Boolean(entry?.isIntersecting);
      syncVisibility(lastIntersecting);
    },
    { rootMargin: '25% 0px 25% 0px' },
  );
  intersection.observe(section);

  const slideObserver =
    slideHost && typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          syncVisibility(lastIntersecting);
        })
      : null;
  if (slideHost && slideObserver) {
    slideObserver.observe(slideHost, { attributes: true, attributeFilter: ['data-slide-active'] });
    syncVisibility(true);
  }

  const unsubscribeRestore = subscribeSharedContextRestore(() => {
    compileStageOnSharedRenderer(
      stage.scene,
      stage.camera,
      stageToneMapping,
      stageToneMappingExposure,
      stageShadowsEnabled,
    );
    if (visible && !document.hidden) {
      renderWarmFrame();
      if (isPreloaderDone()) {
        start();
      }
    } else if (!visible) {
      renderWarmFrame();
    }
  });

  const onVisibilityChange = () => {
    if (document.hidden) {
      stop();
    } else if (visible && isPreloaderDone()) {
      start();
    }
  };
  const onStageRefresh = () => {
    if (visible) {
      renderWarmFrame();
    }
  };
  const onPreloaderDone = () => {
    syncVisibility(lastIntersecting);
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('portfolio:stage-refresh', onStageRefresh);
  window.addEventListener('portfolio:preloader-done', onPreloaderDone);

  return () => {
    window.cancelAnimationFrame(warmRafId);
    window.clearTimeout(warmPostLoadTimer);
    stop();
    visible = false;
    unsubscribeRestore();
    intersection.disconnect();
    slideObserver?.disconnect();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('portfolio:stage-refresh', onStageRefresh);
    window.removeEventListener('portfolio:preloader-done', onPreloaderDone);
    stage.dispose();
  };
}

/* ---------- small math helpers shared by the transition scenes ---------- */

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Remap v from [a, b] into [0, 1] (clamped). */
export const range01 = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

export const smootherstep = (t: number) => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const easeInOutCubic = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** Disposes geometries, materials and textures in a scene graph (preserving shared GLB-cached resources). */
export function disposeObjectTree(root: {
  traverse: (cb: (obj: unknown) => void) => void;
}): void {
  root.traverse((obj) => {
    const mesh = obj as {
      geometry?: { userData?: Record<string, unknown>; dispose: () => void };
      material?: unknown;
    };
    if (mesh.geometry && !mesh.geometry.userData?.__glbCached) {
      mesh.geometry.dispose();
    }
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const mat of materials as Array<
      Record<string, unknown> & { userData?: Record<string, unknown>; dispose: () => void }
    >) {
      if (mat.userData?.__glbCached) continue;
      for (const value of Object.values(mat)) {
        if (
          value &&
          typeof value === 'object' &&
          'isTexture' in value &&
          'dispose' in value &&
          typeof value.dispose === 'function'
        ) {
          const tex = value as { userData?: Record<string, unknown>; dispose: () => void };
          if (!tex.userData?.__glbCached) {
            tex.dispose();
          }
        }
      }
      mat.dispose();
    }
  });
}
