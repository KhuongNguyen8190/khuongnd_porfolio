import type { ExtraSceneId, ScrollySceneState } from '../types/portfolio';

export interface ExtraScenesFrameContext {
  readonly elapsed: number;
  readonly delta: number;
  readonly state: ScrollySceneState;
  readonly effectiveProgress: number;
  readonly pointerX: number;
  readonly pointerY: number;
  readonly reducedMotion: boolean;
}

export function resolveActiveExtraScene(
  state: ScrollySceneState,
  effectiveProgress = state.scrollProgress,
): ExtraSceneId {
  if (!state.preloaderDone) {
    return 'boot-warp';
  }
  if (state.activeChapter === 'skills') {
    return 'skill-constellation';
  }
  if (
    state.activeChapter === 'contact' ||
    (effectiveProgress >= 0.96 && state.activeChapter !== 'projects')
  ) {
    return 'contact-beacon';
  }
  return 'none';
}
