import { useEffect, useRef } from 'react';
import {
  MathUtils,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Timer,
  WebGLRenderer,
} from 'three';
import type { ChapterId, ScrollySceneState } from '../types/portfolio';
import { SECTION_IDS } from '../types/portfolio';
import type { ChapterFrameInput } from '../three/chapterScenes';
import { createChapterScenesController } from '../three/chapterScenes';
import { resolveActiveExtraScene } from '../three/extraScenes';
import { STUDIO_COLORS } from '../three/sceneShaders';
import type { FrameTelemetryPatch } from '../three/webglTelemetry';
import {
  clearTelemetry,
  createInitialTelemetry,
  mergeScrollySceneState,
  publishTelemetry,
  setTextureTelemetryStatus,
  updateFrameTelemetry,
} from '../three/webglTelemetry';

export type ScrollyWebGLCanvasProps = {
  sceneState?: Partial<ScrollySceneState>;
  activeSection?: ChapterId | string;
  className?: string;
};

function computeWindowScrollProgress(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 0;
  }
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  if (maxScroll <= 0) {
    return 0;
  }
  return MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
}

/**
 * Full-viewport 2D Orthographic Three.js Canvas powered by interactive particles
 * and subtle architectural paper shaders (Zero distracting primitive 3D geometry).
 */
export function ScrollyWebGLCanvas({
  sceneState,
  activeSection,
  className = '',
}: ScrollyWebGLCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasExplicitScroll = sceneState?.scrollProgress !== undefined;
  const mergedState = mergeScrollySceneState(sceneState, activeSection);

  const latestStateRef = useRef<ScrollySceneState>(mergedState);
  const hasExplicitScrollRef = useRef<boolean>(hasExplicitScroll);

  useEffect(() => {
    latestStateRef.current = mergedState;
    hasExplicitScrollRef.current = hasExplicitScroll;
    if (typeof window !== 'undefined' && window.__PORTFOLIO_3D__) {
      window.__PORTFOLIO_3D__.preloaderDone = mergedState.preloaderDone;
      window.__PORTFOLIO_3D__.activeChapter = mergedState.activeChapter;
    }
  }, [mergedState, hasExplicitScroll]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') {
      return undefined;
    }

    let unmounted = false;
    const telemetry = createInitialTelemetry();
    const initState = latestStateRef.current;
    telemetry.activeChapter = initState.activeChapter;
    telemetry.activeExtraScene = resolveActiveExtraScene(initState, initState.scrollProgress);
    telemetry.scrollProgress = initState.scrollProgress;
    telemetry.preloaderDone = initState.preloaderDone;
    publishTelemetry(telemetry);

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return () => {
        clearTelemetry();
      };
    }

    const glCtx = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' &&
      glCtx instanceof WebGL2RenderingContext;
    telemetry.webglVersion = isWebGL2 ? 'WebGL2' : 'WebGL1';

    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(STUDIO_COLORS.canvas, 1);

    const getInitialViewport = () => ({
      width: Math.max(1, window.innerWidth),
      height: Math.max(1, window.innerHeight),
    });

    const initialSize = getInitialViewport();
    const isMobileViewport = initialSize.width < 768;

    const scene = new Scene();
    const camera = new OrthographicCamera(
      -initialSize.width / 2,
      initialSize.width / 2,
      initialSize.height / 2,
      -initialSize.height / 2,
      -10,
      10,
    );
    camera.position.set(0, 0, 5);

    const controller = createChapterScenesController({ isMobile: isMobileViewport });
    controller.setViewport(initialSize.width, initialSize.height);
    scene.add(controller.root);

    const updateSize = () => {
      if (unmounted) return;
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const dprCap = width < 768 ? 1.25 : 1.75;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      renderer.setSize(width, height, false);

      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();

      controller.setViewport(width, height);
    };
    updateSize();

    try {
      renderer.compile(scene, camera);
    } catch {
      // Non-fatal; shaders will compile on first render
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateSize)
        : null;
    if (resizeObserver && canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }
    window.addEventListener('resize', updateSize, { passive: true });

    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerAppliedX = 0;
    let pointerAppliedY = 0;
    let pointerAppliedCount = 0;

    const pointerFineQuery = window.matchMedia('(pointer: fine)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isPointerFine = pointerFineQuery.matches;
    let isReducedMotion = reducedMotionQuery.matches;

    const onPointerMediaChange = (event: MediaQueryListEvent) => {
      isPointerFine = event.matches;
      if (!isPointerFine) {
        pointerTargetX = 0;
        pointerTargetY = 0;
      }
    };
    const onReducedMotionChange = (event: MediaQueryListEvent) => {
      isReducedMotion = event.matches;
      if (isReducedMotion) {
        pointerTargetX = 0;
        pointerTargetY = 0;
        pointerAppliedX = 0;
        pointerAppliedY = 0;
      }
    };
    pointerFineQuery.addEventListener('change', onPointerMediaChange);
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    const onPointerMove = (event: PointerEvent) => {
      if (isReducedMotion) return;
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const normX = MathUtils.clamp((event.clientX / width) * 2 - 1, -1, 1);
      const normY = MathUtils.clamp(-((event.clientY / height) * 2 - 1), -1, 1);
      pointerTargetX = normX;
      pointerTargetY = normY;
      telemetry.pointerNormalized[0] = Math.round(normX * 10000) / 10000;
      telemetry.pointerNormalized[1] = Math.round(normY * 10000) / 10000;
      pointerAppliedCount += 1;
      controller.addPointerTouch(normX, normY);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const abortTextures = controller.loadTextures((key, status) => {
      if (!unmounted) {
        setTextureTelemetryStatus(telemetry, key, status);
      }
    }, 3000);

    telemetry.initialized = true;
    publishTelemetry(telemetry);

    const timer = new Timer();
    let rafId = 0;

    const mutableFrameInput: {
      elapsed: number;
      delta: number;
      state: ScrollySceneState;
      pointerX: number;
      pointerY: number;
      reducedMotion: boolean;
    } = {
      elapsed: 0,
      delta: 0,
      state: initState,
      pointerX: 0,
      pointerY: 0,
      reducedMotion: isReducedMotion,
    };

    const camPosTuple: [number, number, number] = [0, 0, 5];
    const camRotTuple: [number, number, number] = [0, 0, 0];
    const pointerTuple: [number, number] = [0, 0];
    const mutableTelemetryPatch: FrameTelemetryPatch = {
      activeChapter: initState.activeChapter,
      activeExtraScene: telemetry.activeExtraScene,
      scrollProgress: initState.scrollProgress,
      cameraPosition: camPosTuple,
      cameraRotation: camRotTuple,
      pointerNormalized: pointerTuple,
      pointerApplied: 0,
      drawCalls: 0,
      preloaderDone: initState.preloaderDone,
    };

    const renderFrame = (timestamp: number) => {
      if (unmounted) return;
      timer.update(timestamp);
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = isReducedMotion ? 0 : timer.getElapsed();

      const state = latestStateRef.current;
      const chapterIdx = Math.max(0, SECTION_IDS.indexOf(state.activeChapter));
      const chapterProgress = chapterIdx / Math.max(1, SECTION_IDS.length - 1);
      const scrollYRatio = hasExplicitScrollRef.current
        ? state.scrollProgress
        : computeWindowScrollProgress();
      const effectiveProgress = Math.max(
        state.scrollProgress,
        scrollYRatio,
        chapterProgress * 0.92,
      );

      if (isReducedMotion) {
        pointerAppliedX = 0;
        pointerAppliedY = 0;
      } else {
        const dampFactor = 1 - Math.exp(-8 * delta);
        pointerAppliedX = MathUtils.lerp(pointerAppliedX, pointerTargetX, dampFactor);
        pointerAppliedY = MathUtils.lerp(pointerAppliedY, pointerTargetY, dampFactor);
      }

      mutableFrameInput.elapsed = elapsed;
      mutableFrameInput.delta = delta;
      mutableFrameInput.state = state;
      mutableFrameInput.pointerX = pointerAppliedX;
      mutableFrameInput.pointerY = pointerAppliedY;
      mutableFrameInput.reducedMotion = isReducedMotion;

      controller.update(mutableFrameInput as ChapterFrameInput, effectiveProgress);
      const activeExtraScene = resolveActiveExtraScene(state, effectiveProgress);

      renderer.render(scene, camera);

      camPosTuple[0] = camera.position.x + pointerAppliedX * 0.08;
      camPosTuple[1] = camera.position.y + pointerAppliedY * 0.08;
      camPosTuple[2] = camera.position.z;
      camRotTuple[0] = pointerAppliedY * 0.01;
      camRotTuple[1] = pointerAppliedX * 0.01;
      camRotTuple[2] = 0;
      pointerTuple[0] = pointerTargetX;
      pointerTuple[1] = pointerTargetY;

      mutableTelemetryPatch.activeChapter = state.activeChapter;
      mutableTelemetryPatch.activeExtraScene = activeExtraScene;
      mutableTelemetryPatch.scrollProgress = effectiveProgress;
      mutableTelemetryPatch.pointerApplied = pointerAppliedCount;
      mutableTelemetryPatch.drawCalls = renderer.info.render.calls;
      mutableTelemetryPatch.preloaderDone = state.preloaderDone;

      updateFrameTelemetry(telemetry, mutableTelemetryPatch);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (unmounted) return;
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      telemetry.contextLost = true;
      publishTelemetry(telemetry);
      window.cancelAnimationFrame(rafId);
    };

    const onContextRestored = () => {
      telemetry.contextLost = false;
      publishTelemetry(telemetry);
      timer.reset();
      if (!document.hidden) startLoop();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else if (!telemetry.contextLost && !unmounted) {
        timer.reset();
        startLoop();
      }
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    document.addEventListener('visibilitychange', onVisibilityChange);

    startLoop();

    return () => {
      unmounted = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('pointermove', onPointerMove);
      pointerFineQuery.removeEventListener('change', onPointerMediaChange);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      abortTextures();
      timer.dispose();
      controller.dispose();
      scene.clear();
      renderer.renderLists?.dispose();
      renderer.dispose();
      clearTelemetry();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="scrolly-webgl-canvas"
      className={`no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`.trim()}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block h-full w-full pointer-events-none"
      />
    </div>
  );
}

export default ScrollyWebGLCanvas;
