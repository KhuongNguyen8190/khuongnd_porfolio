import { easeInOutCubic, range01, smootherstep } from './pinnedStage';

export interface EyebrowRevealOptions {
  exitStart?: number;
  exitEnd?: number;
  driftX?: number;
  driftY?: number;
}

export interface HeadlineMaskRevealOptions {
  exitStart?: number;
  exitEnd?: number;
  driftX?: number;
  driftY?: number;
  offsetY?: number;
}

export interface StaggerRevealOptions {
  offsetX?: number;
  offsetY?: number;
  exitStart?: number;
  exitEnd?: number;
  driftX?: number;
  driftY?: number;
  interactive?: boolean;
}

let cachedReducedMotionQuery: MediaQueryList | null = null;

function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (!cachedReducedMotionQuery) {
    cachedReducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  return cachedReducedMotionQuery.matches;
}

function computeProgressSegment(p: number, start: number, end: number): number {
  if (end <= start) {
    return p >= start ? 1 : 0;
  }
  return range01(p, start, end);
}

function computeExitProgress(p: number, exitStart?: number, exitEnd?: number): number {
  if (exitStart === undefined || exitEnd === undefined) {
    return 0;
  }
  return easeInOutCubic(computeProgressSegment(p, exitStart, exitEnd));
}

/**
 * Horizontal slide-in eyebrow paired with a crisp hairline `scaleX` draw.
 * Zero React re-renders — mutates GPU-compositor styles directly inside rAF.
 */
export function applyEyebrowReveal(
  el: HTMLElement | null,
  lineEl: HTMLElement | null,
  p: number,
  start: number,
  end: number,
  opts?: EyebrowRevealOptions,
): void {
  const outT = computeExitProgress(p, opts?.exitStart, opts?.exitEnd);

  if (isReducedMotionPreferred()) {
    const visibleAlpha = opts?.exitStart !== undefined ? 1 - outT : 1;
    if (el) {
      el.style.opacity = visibleAlpha.toFixed(3);
      el.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (lineEl) {
      lineEl.style.transformOrigin = '0% 50%';
      lineEl.style.transform = `scaleX(${visibleAlpha.toFixed(4)})`;
      lineEl.style.opacity = visibleAlpha.toFixed(3);
    }
    return;
  }

  const inT = smootherstep(computeProgressSegment(p, start, end));
  const alpha = inT * (1 - outT);
  const driftX = opts?.driftX ?? 0;
  const driftY = opts?.driftY ?? 0;

  if (el) {
    const tx = (1 - inT) * -18 - outT * 10 + driftX;
    const ty = -outT * 6 + driftY;
    el.style.opacity = alpha.toFixed(3);
    el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
  }

  if (lineEl) {
    const scaleX = Math.max(0, Math.min(1, alpha));
    lineEl.style.transformOrigin = '0% 50%';
    lineEl.style.transform = `scaleX(${scaleX.toFixed(4)})`;
    lineEl.style.opacity = Math.min(1, alpha * 1.15).toFixed(3);
  }
}

/**
 * Editorial upward headline reveal combining `clip-path: inset(...)` with `translate3d`.
 * Clears `clip-path` at rest so tall Vietnamese diacritics and descenders are never clipped.
 */
export function applyHeadlineMaskReveal(
  el: HTMLElement | null,
  p: number,
  start: number,
  end: number,
  opts?: HeadlineMaskRevealOptions,
): void {
  if (!el) return;

  const outT = computeExitProgress(p, opts?.exitStart, opts?.exitEnd);

  if (isReducedMotionPreferred()) {
    const visibleAlpha = opts?.exitStart !== undefined ? 1 - outT : 1;
    el.style.opacity = visibleAlpha.toFixed(3);
    el.style.transform = 'translate3d(0px, 0px, 0)';
    el.style.clipPath = 'none';
    return;
  }

  const inT = smootherstep(computeProgressSegment(p, start, end));
  const offsetY = opts?.offsetY ?? 28;
  const driftX = opts?.driftX ?? 0;
  const driftY = opts?.driftY ?? 0;

  const alpha = Math.min(1, inT * 1.25) * (1 - outT);
  const tx = driftX;
  const ty = (1 - inT) * offsetY - outT * (offsetY * 0.55) + driftY;
  const insetBottom = (1 - inT) * 100;

  el.style.opacity = alpha.toFixed(3);
  el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
  el.style.clipPath = inT >= 0.995 ? 'none' : `inset(0% 0% ${insetBottom.toFixed(2)}% 0%)`;
}

/**
 * Sequential staggered element reveal with optional directional entry, exit drift,
 * and automatic `pointer-events` gating for interactive controls.
 */
export function applyStaggerReveal(
  el: HTMLElement | null,
  p: number,
  start: number,
  end: number,
  opts?: StaggerRevealOptions,
): void {
  if (!el) return;

  const outT = computeExitProgress(p, opts?.exitStart, opts?.exitEnd);

  if (isReducedMotionPreferred()) {
    const visibleAlpha = opts?.exitStart !== undefined ? 1 - outT : 1;
    el.style.opacity = visibleAlpha.toFixed(3);
    el.style.transform = 'translate3d(0px, 0px, 0)';
    if (opts?.interactive) {
      el.style.pointerEvents = visibleAlpha > 0.25 ? 'auto' : 'none';
    }
    return;
  }

  const inT = smootherstep(computeProgressSegment(p, start, end));
  const alpha = inT * (1 - outT);
  const offsetX = opts?.offsetX ?? 0;
  const offsetY = opts?.offsetY ?? 22;
  const driftX = opts?.driftX ?? 0;
  const driftY = opts?.driftY ?? 0;

  const tx = (1 - inT) * offsetX + driftX;
  const ty = (1 - inT) * offsetY - outT * 14 + driftY;

  el.style.opacity = alpha.toFixed(3);
  el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;

  if (opts?.interactive) {
    el.style.pointerEvents = alpha > 0.25 ? 'auto' : 'none';
  }
}

/**
 * Frame-rate independent exponential damping for 3D-to-2D anchor tracking.
 */
export function dampAnchor(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  const safeDt = Math.max(0, Math.min(dt, 0.1));
  const safeLambda = Math.max(0, lambda);
  const factor = 1 - Math.exp(-safeLambda * safeDt);
  const next = current + (target - current) * factor;
  return Math.abs(target - next) < 0.0001 ? target : next;
}

/**
 * Clamp projected screen coordinates or offsets within a readable viewport safe zone.
 */
export function clampSafeZone(val: number, min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return val < lo ? lo : val > hi ? hi : val;
}
