import {
  ACESFilmicToneMapping,
  MathUtils,
  PCFSoftShadowMap,
  type PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

/**
 * Shared engine for scroll-scrubbed, sticky full-viewport Three.js transitions.
 *
 * - The section is tall (e.g. 300dvh) and holds a `sticky top-0 h-dvh` canvas.
 * - progress = how far the sticky stage has travelled through its section (0 → 1).
 * - Rendering only runs while the section is near the viewport (IntersectionObserver).
 * - Progress is critically-damped on top of Lenis smoothing for buttery 120fps scrubbing,
 *   and remains fully deterministic so scrolling backwards replays the shot in reverse.
 */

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

export function mountPinnedStage({
  canvas,
  section,
  create,
  smoothing = 9,
  shadows = false,
  onProgress,
}: MountPinnedStageOptions): () => void {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return () => { };
  }

  const isMobile = window.innerWidth < 768;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  if (shadows && !isMobile) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
  }

  const stage = create({ renderer, isMobile });

  let width = 1;
  let height = 1;
  const resize = () => {
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.setSize(width, height, false);
    stage.camera.aspect = width / height;
    stage.camera.updateProjectionMatrix();
    stage.resize?.(width, height);
  };
  resize();

  // Warm up initial scene shaders before the first visible animation frame
  try {
    renderer.compile(stage.scene, stage.camera);
  } catch {
    // Non-fatal if scene compiles lazily on first render
  }

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(canvas);
  window.addEventListener('resize', resize, { passive: true });

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let visible = false;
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
    renderer.render(stage.scene, stage.camera);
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
  const syncVisibility = (isIntersecting: boolean) => {
    const nowVisible = slideHost ? slideHost.dataset.slideActive === '1' : isIntersecting;
    if (nowVisible && !visible) {
      visible = true;
      needsSnap = true;
      start();
    } else if (!nowVisible && visible) {
      visible = false;
      stop();
    }
  };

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

  const onContextLost = (event: Event) => {
    event.preventDefault();
    stop();
  };
  const onContextRestored = () => {
    if (visible && !document.hidden) start();
  };
  const onVisibilityChange = () => {
    if (document.hidden) {
      stop();
    } else if (visible) {
      start();
    }
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    stop();
    visible = false;
    intersection.disconnect();
    slideObserver?.disconnect();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    stage.dispose();
    renderer.renderLists.dispose();
    renderer.dispose();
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
