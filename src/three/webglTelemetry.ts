import type {
  ChapterId,
  ExtraSceneId,
  Portfolio3DTelemetry,
  ScrollySceneState,
} from '../types/portfolio';
import { SECTION_IDS } from '../types/portfolio';

export type TextureLoadStatus = 'pending' | 'loaded' | 'fallback';

export type SceneTextureKey =
  | 'scene-1'
  | 'scene-2'
  | 'scene-3'
  | 'scene-4'
  | 'scene-5';

export const SCENE_TEXTURE_KEYS: readonly SceneTextureKey[] = [
  'scene-1',
  'scene-2',
  'scene-3',
  'scene-4',
  'scene-5',
] as const;

export const DEFAULT_SCROLLY_SCENE_STATE: ScrollySceneState = {
  activeChapter: 'prologue',
  scrollProgress: 0,
  heroZoomProgress: 0,
  timelineProgress: 0,
  activeBeatIndex: 0,
  aiopsSimPhase: 'idle',
  hoveredProjectIndex: null,
  preloaderDone: true,
};

const VALID_CHAPTER_SET = new Set<string>(SECTION_IDS);

export function normalizeChapterId(value: string | undefined): ChapterId {
  if (!value) {
    return 'prologue';
  }
  if (value === 'origin') {
    return 'prologue';
  }
  if (VALID_CHAPTER_SET.has(value)) {
    return value as ChapterId;
  }
  return 'prologue';
}

export function mergeScrollySceneState(
  sceneState?: Partial<ScrollySceneState>,
  activeSection?: ChapterId | string,
): ScrollySceneState {
  const fallbackChapter = normalizeChapterId(activeSection);
  const resolvedChapter = sceneState?.activeChapter
    ? normalizeChapterId(sceneState.activeChapter)
    : fallbackChapter;

  return {
    activeChapter: resolvedChapter,
    scrollProgress: sceneState?.scrollProgress ?? DEFAULT_SCROLLY_SCENE_STATE.scrollProgress,
    heroZoomProgress: sceneState?.heroZoomProgress ?? DEFAULT_SCROLLY_SCENE_STATE.heroZoomProgress,
    timelineProgress: sceneState?.timelineProgress ?? DEFAULT_SCROLLY_SCENE_STATE.timelineProgress,
    activeBeatIndex: sceneState?.activeBeatIndex ?? DEFAULT_SCROLLY_SCENE_STATE.activeBeatIndex,
    aiopsSimPhase: sceneState?.aiopsSimPhase ?? DEFAULT_SCROLLY_SCENE_STATE.aiopsSimPhase,
    hoveredProjectIndex:
      sceneState?.hoveredProjectIndex !== undefined
        ? sceneState.hoveredProjectIndex
        : DEFAULT_SCROLLY_SCENE_STATE.hoveredProjectIndex,
    preloaderDone: sceneState?.preloaderDone ?? DEFAULT_SCROLLY_SCENE_STATE.preloaderDone,
  };
}

function round4(value: number): number {
  const rounded = Math.round(value * 10000) / 10000;
  return rounded === 0 ? 0 : rounded;
}

export function createInitialTelemetry(): Portfolio3DTelemetry {
  return {
    initialized: false,
    contextLost: false,
    webglVersion: '',
    activeChapter: 'prologue',
    activeExtraScene: 'boot-warp',
    scrollProgress: 0,
    cameraPosition: [0.2, 0.35, 6.6],
    cameraRotation: [0, 0, 0],
    pointerNormalized: [0, 0],
    pointerApplied: 0,
    texturesLoaded: {
      'scene-1': 'pending',
      'scene-2': 'pending',
      'scene-3': 'pending',
      'scene-4': 'pending',
      'scene-5': 'pending',
    },
    frameCount: 0,
    drawCalls: 0,
    preloaderDone: false,
  };
}

export function publishTelemetry(telemetry: Portfolio3DTelemetry): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.__PORTFOLIO_3D__ = telemetry;
}

export function setTextureTelemetryStatus(
  telemetry: Portfolio3DTelemetry,
  key: SceneTextureKey,
  status: TextureLoadStatus,
): void {
  telemetry.texturesLoaded[key] = status;
  publishTelemetry(telemetry);
}

export interface FrameTelemetryPatch {
  activeChapter: ChapterId;
  activeExtraScene: ExtraSceneId;
  scrollProgress: number;
  cameraPosition: readonly [number, number, number];
  cameraRotation: readonly [number, number, number];
  pointerNormalized: readonly [number, number];
  pointerApplied: number;
  drawCalls: number;
  preloaderDone: boolean;
}

export function updateFrameTelemetry(
  telemetry: Portfolio3DTelemetry,
  patch: FrameTelemetryPatch,
): void {
  telemetry.activeChapter = patch.activeChapter;
  telemetry.activeExtraScene = patch.activeExtraScene;
  telemetry.scrollProgress = round4(patch.scrollProgress);
  telemetry.cameraPosition[0] = round4(patch.cameraPosition[0]);
  telemetry.cameraPosition[1] = round4(patch.cameraPosition[1]);
  telemetry.cameraPosition[2] = round4(patch.cameraPosition[2]);
  telemetry.cameraRotation[0] = round4(patch.cameraRotation[0]);
  telemetry.cameraRotation[1] = round4(patch.cameraRotation[1]);
  telemetry.cameraRotation[2] = round4(patch.cameraRotation[2]);
  telemetry.pointerNormalized[0] = round4(patch.pointerNormalized[0]);
  telemetry.pointerNormalized[1] = round4(patch.pointerNormalized[1]);
  telemetry.pointerApplied = patch.pointerApplied;
  telemetry.frameCount += 1;
  telemetry.drawCalls = patch.drawCalls;
  telemetry.preloaderDone = patch.preloaderDone;
  publishTelemetry(telemetry);
}

export function clearTelemetry(): void {
  if (typeof window === 'undefined') {
    return;
  }
  delete window.__PORTFOLIO_3D__;
}
