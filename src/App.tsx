import { MotionConfig, useReducedMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BootPreloader } from './components/BootPreloader';
import { Navbar } from './components/Navbar';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext';
import { SECTION_IDS, type ChapterId } from './types/portfolio';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const smootherstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const loadHeroSection = () => import('./components/HeroSection');
const loadChapterBattleground = () => import('./components/ChapterBattleground');
const loadChapterSkills = () => import('./components/ChapterSkills');
const loadChapterArsenal = () => import('./components/ChapterArsenal');
const loadFooterSection = () => import('./components/FooterSection');

const HeroSection = lazy(loadHeroSection);
const ChapterBattleground = lazy(loadChapterBattleground);
const ChapterSkills = lazy(loadChapterSkills);
const ChapterArsenal = lazy(loadChapterArsenal);
const FooterSection = lazy(loadFooterSection);

const CHAPTER_CHUNK_LOADERS = [
  loadHeroSection,
  loadChapterBattleground,
  loadChapterSkills,
  loadChapterArsenal,
  loadFooterSection,
] as const;

const prefetchedChunks = new Set<number>();

function prefetchChapterChunk(index: number): void {
  if (index < 0 || index >= CHAPTER_CHUNK_LOADERS.length || prefetchedChunks.has(index)) {
    return;
  }
  prefetchedChunks.add(index);
  void CHAPTER_CHUNK_LOADERS[index]?.().catch(() => {
    prefetchedChunks.delete(index);
  });
}

function prefetchAllChapterChunks(): void {
  for (let i = 0; i < CHAPTER_CHUNK_LOADERS.length; i += 1) {
    prefetchChapterChunk(i);
  }
}

/**
 * Continuous Unbroken Master Video Timeline
 *
 * - Single `globalProgress ∈ [0, 1]` scrubbed seamlessly across all 6 acts with zero
 *   slide stops, zero transition locks, and zero WebGL context creation/destruction.
 * - Each act `i` sits at `zIndex = 10 + i`. Act `i + 1` fades `0 -> 1` on top of opaque
 *   Act `i` across `[act_{i+1}.start, act_{i+1}.start + OVERLAP]` while BOTH acts keep
 *   animating in 3D, guaranteeing 100% solid pixel coverage with zero bleed-through dip.
 */
const TOTAL_WHEEL_SPAN = 24000;
const OVERLAP = 0.016;
const WAKE_MARGIN = 0.005;
const SOLO_PROGRESS_START = 0.02;
const SOLO_PROGRESS_END = 0.94;

interface ActTimeline {
  id: ChapterId;
  start: number;
  end: number;
  navAt: number;
  fallbackBg: string;
}

const ACTS: readonly ActTimeline[] = [
  { id: 'prologue', start: 0.0, end: 0.2, navAt: 0.0, fallbackBg: '#111113' },
  { id: 'battleground', start: 0.184, end: 0.386, navAt: 0.2, fallbackBg: '#0F1926' },
  { id: 'skills', start: 0.37, end: 0.636, navAt: 0.386, fallbackBg: '#0D1321' },
  { id: 'projects', start: 0.62, end: 0.846, navAt: 0.636, fallbackBg: '#101528' },
  { id: 'contact', start: 0.83, end: 1.0, navAt: 0.846, fallbackBg: '#181410' },
];

const CHAPTER_TO_ACT: Record<ChapterId, number> = {
  prologue: 0,
  battleground: 1,
  skills: 2,
  projects: 3,
  contact: 4,
};

function isChapterId(value: string): value is ChapterId {
  return (SECTION_IDS as readonly string[]).includes(value);
}

function resolveDominantAct(g: number): number {
  for (let i = ACTS.length - 1; i >= 1; i -= 1) {
    const act = ACTS[i];
    if (act && g >= act.start + OVERLAP * 0.5) {
      return i;
    }
  }
  return 0;
}

/**
 * Maps global timeline `g ∈ [0, 1]` to local act progress `[0, 1]`.
 * - During fade-in (`[act.start, act.start + OVERLAP]` for acts `i > 0`), local progress glides
 *   gently `0.00 -> SOLO_PROGRESS_START` (`0.03`) so the opening 3D establishing shot (e.g. the
 *   full NOC Desktop Workstation) is 100% visible at full opacity BEFORE camera zoom begins.
 * - Across full solid solo visibility (`[soloStart, soloEnd]`), local progress sweeps
 *   `SOLO_PROGRESS_START -> SOLO_PROGRESS_END` (`0.03 -> 0.96`).
 * - During fade-out under the next act (`[soloEnd, act.end]`), local progress glides `0.96 -> 1.00`.
 */
function computeActLocalProgress(actIndex: number, g: number): number {
  const act = ACTS[actIndex];
  if (!act) return 0;

  const hasFadeIn = actIndex > 0;
  const nextAct = actIndex < ACTS.length - 1 ? ACTS[actIndex + 1] : undefined;

  const soloStart = hasFadeIn ? act.start + OVERLAP : act.start;
  const soloEnd = nextAct ? nextAct.start : act.end;
  const pStart = hasFadeIn ? SOLO_PROGRESS_START : 0;
  const pEnd = nextAct ? SOLO_PROGRESS_END : 1;

  if (hasFadeIn && g <= soloStart) {
    return clamp01((g - act.start) / Math.max(0.0001, soloStart - act.start)) * pStart;
  }
  if (!nextAct || g <= soloEnd) {
    return (
      pStart +
      clamp01((g - soloStart) / Math.max(0.0001, soloEnd - soloStart)) * (pEnd - pStart)
    );
  }
  return pEnd + clamp01((g - soloEnd) / Math.max(0.0001, act.end - soloEnd)) * (1 - pEnd);
}

function computeGlobalFromActLocal(actIndex: number, localProgress: number): number {
  const act = ACTS[actIndex];
  if (!act) return 0;
  const cp = clamp01(localProgress);

  const hasFadeIn = actIndex > 0;
  const nextAct = actIndex < ACTS.length - 1 ? ACTS[actIndex + 1] : undefined;

  const soloStart = hasFadeIn ? act.start + OVERLAP : act.start;
  const soloEnd = nextAct ? nextAct.start : act.end;
  const pStart = hasFadeIn ? SOLO_PROGRESS_START : 0;
  const pEnd = nextAct ? SOLO_PROGRESS_END : 1;

  if (hasFadeIn && cp <= pStart) {
    return clamp01(act.start + (cp / Math.max(0.0001, pStart)) * (soloStart - act.start));
  }
  if (!nextAct || cp <= pEnd) {
    return clamp01(
      soloStart + ((cp - pStart) / Math.max(0.0001, pEnd - pStart)) * (soloEnd - soloStart),
    );
  }
  return clamp01(
    soloEnd + ((cp - pEnd) / Math.max(0.0001, 1 - pEnd)) * (act.end - soloEnd),
  );
}

function resolveInitialGlobalProgress(): number {
  if (typeof window !== 'undefined' && window.location.hash) {
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    } catch {
      // Ignore history restrictions in sandboxed frames
    }
  }
  return 0;
}

interface CachedHostDomState {
  active: string;
  visibility: string;
  opacity: string;
  progress: string;
  pointerEvents: string;
  inert: boolean;
}

function PortfolioShell() {
  const { t } = usePreferences();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const prefersReducedMotionRef = useRef(prefersReducedMotion);

  const initialGlobal = useMemo(() => resolveInitialGlobalProgress(), []);
  const initialDominant = useMemo(() => resolveDominantAct(initialGlobal), [initialGlobal]);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [stagesReadyToMount, setStagesReadyToMount] = useState(false);
  const [activeSlide, setActiveSlide] = useState<number>(initialDominant);

  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cachedDomStateRef = useRef<(CachedHostDomState | null)[]>([]);
  const activeSlideRef = useRef<number>(initialDominant);
  const targetGlobalRef = useRef<number>(initialGlobal);
  const currentGlobalRef = useRef<number>(initialGlobal);
  const wakeScrubLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    prefersReducedMotionRef.current = prefersReducedMotion;
  }, [prefersReducedMotion]);

  const activeSection: ChapterId = ACTS[activeSlide]?.id ?? 'prologue';

  const applyTimelineAt = useCallback(
    (g: number, options?: { syncHash?: boolean; forceAll?: boolean }) => {
      const clampedG = clamp01(g);
      const syncHash = options?.syncHash !== false;
      const forceAll = Boolean(options?.forceAll);

      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--master-progress', clampedG.toFixed(4));
      }

      const dominantIdx = resolveDominantAct(clampedG);
      const reduced = prefersReducedMotionRef.current;

      for (let i = 0; i < ACTS.length; i += 1) {
        const host = slideRefs.current[i];
        const act = ACTS[i];
        if (!host || !act) continue;

        const inWakeWindow =
          (i === 0 ? true : clampedG >= act.start - WAKE_MARGIN) &&
          (i === ACTS.length - 1 ? true : clampedG <= act.end + WAKE_MARGIN);

        let opacityNum = 0;
        if (inWakeWindow) {
          if (i === 0) {
            opacityNum = 1;
          } else if (clampedG <= act.start) {
            opacityNum = 0;
          } else if (clampedG >= act.start + OVERLAP) {
            opacityNum = 1;
          } else if (reduced) {
            opacityNum = clampedG >= act.start + OVERLAP * 0.5 ? 1 : 0;
          } else {
            opacityNum = smootherstep((clampedG - act.start) / OVERLAP);
          }
        }

        const nextActive = inWakeWindow ? '1' : '0';
        const nextVisibility = inWakeWindow ? 'visible' : 'hidden';
        const nextOpacity =
          opacityNum <= 0.0001 ? '0' : opacityNum >= 0.9999 ? '1' : opacityNum.toFixed(4);
        const isDominant = i === dominantIdx;
        const nextPointerEvents = isDominant ? 'auto' : 'none';
        const nextInert = !isDominant;

        let cached = cachedDomStateRef.current[i];
        if (!cached) {
          cached = {
            active: '',
            visibility: '',
            opacity: '',
            progress: '',
            pointerEvents: '',
            inert: !nextInert,
          };
          cachedDomStateRef.current[i] = cached;
        }

        if (forceAll || inWakeWindow) {
          const localP = computeActLocalProgress(i, clampedG);
          const nextProgress = localP.toFixed(4);
          if (forceAll || cached.progress !== nextProgress) {
            host.dataset.slideProgress = nextProgress;
            cached.progress = nextProgress;
          }
        }

        if (forceAll || cached.visibility !== nextVisibility) {
          host.style.visibility = nextVisibility;
          cached.visibility = nextVisibility;
        }
        if (forceAll || cached.opacity !== nextOpacity) {
          host.style.opacity = nextOpacity;
          cached.opacity = nextOpacity;
        }
        if (forceAll || cached.active !== nextActive) {
          host.dataset.slideActive = nextActive;
          cached.active = nextActive;
        }
        if (forceAll || cached.pointerEvents !== nextPointerEvents) {
          host.style.pointerEvents = nextPointerEvents;
          cached.pointerEvents = nextPointerEvents;
        }
        if (forceAll || cached.inert !== nextInert) {
          if (nextInert && typeof document !== 'undefined' && host.contains(document.activeElement)) {
            (document.activeElement as HTMLElement | null)?.blur?.();
          }
          host.inert = nextInert;
          cached.inert = nextInert;
        }
      }

      if (dominantIdx !== activeSlideRef.current) {
        activeSlideRef.current = dominantIdx;
        setActiveSlide(dominantIdx);

        if (syncHash && typeof window !== 'undefined') {
          const targetId = ACTS[dominantIdx]?.id;
          if (targetId && window.location.hash !== `#${targetId}`) {
            try {
              window.history.replaceState(null, '', `#${targetId}`);
            } catch {
              // Ignore history restrictions in sandboxed frames
            }
          }
        }
      } else if (forceAll && syncHash && typeof window !== 'undefined' && dominantIdx > 0) {
        const targetId = ACTS[dominantIdx]?.id;
        if (targetId && window.location.hash !== `#${targetId}`) {
          try {
            window.history.replaceState(null, '', `#${targetId}`);
          } catch {
            // Ignore history restrictions in sandboxed frames
          }
        }
      }
    },
    [],
  );

  // Sync initial DOM attributes once on mount and whenever reduced-motion toggles
  useEffect(() => {
    applyTimelineAt(currentGlobalRef.current, { syncHash: false, forceAll: true });
  }, [applyTimelineAt, prefersReducedMotion, preloaderDone]);

  // Demand-driven 120fps rAF loop for continuous film scrubbing (zero idle CPU, zero per-frame React re-renders)
  useEffect(() => {
    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      rafId = 0;
      const dt = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = targetGlobalRef.current;
      const curr = currentGlobalRef.current;
      const next = prefersReducedMotionRef.current
        ? target
        : curr + (target - curr) * (1 - Math.exp(-7.6 * dt));
      const snapped = Math.abs(target - next) < 0.0001 ? target : next;

      if (snapped !== curr) {
        currentGlobalRef.current = snapped;
        applyTimelineAt(snapped);
      }

      if (Math.abs(targetGlobalRef.current - currentGlobalRef.current) >= 0.0001) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    wakeScrubLoopRef.current = () => {
      if (rafId !== 0) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    return () => {
      wakeScrubLoopRef.current = () => {};
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [applyTimelineAt]);

  const seekGlobalProgress = useCallback(
    (nextGlobal: number, options?: { immediate?: boolean; syncHash?: boolean }) => {
      const clamped = clamp01(nextGlobal);
      const immediate = Boolean(options?.immediate) || prefersReducedMotionRef.current;
      targetGlobalRef.current = clamped;

      if (immediate) {
        currentGlobalRef.current = clamped;
        applyTimelineAt(clamped, { syncHash: options?.syncHash });
      } else {
        if (options?.syncHash && typeof window !== 'undefined') {
          const destIdx = resolveDominantAct(clamped);
          const destId = ACTS[destIdx]?.id;
          if (destId && window.location.hash !== `#${destId}`) {
            try {
              window.history.replaceState(null, '', `#${destId}`);
            } catch {
              // Ignore history restrictions in sandboxed frames
            }
          }
        }
        wakeScrubLoopRef.current();
      }
    },
    [applyTimelineAt],
  );

  const navigateToAct = useCallback(
    (
      actIndex: number,
      localProgress?: number,
      options?: { immediate?: boolean; syncHash?: boolean },
    ) => {
      const clampedIdx = Math.max(0, Math.min(ACTS.length - 1, Math.round(actIndex)));
      const act = ACTS[clampedIdx];
      if (!act) return;

      const hasExplicitProgress =
        typeof localProgress === 'number' && Number.isFinite(localProgress) && localProgress > 0;
      const destGlobal = hasExplicitProgress
        ? Math.max(
            clampedIdx === 0 ? 0 : act.start + OVERLAP,
            computeGlobalFromActLocal(clampedIdx, localProgress),
          )
        : act.navAt;

      seekGlobalProgress(destGlobal, {
        immediate: options?.immediate,
        syncHash: options?.syncHash ?? true,
      });
    },
    [seekGlobalProgress],
  );

  const navigateToChapter = useCallback(
    (chapter: ChapterId) => {
      const targetAct = CHAPTER_TO_ACT[chapter];
      if (typeof targetAct === 'number') {
        navigateToAct(targetAct, 0, { syncHash: true });
      }
    },
    [navigateToAct],
  );

  // Prefetch all 6 chapter JS chunks while BootPreloader runs so Suspense never flashes
  const handlePreloadReady = useCallback(() => {
    prefetchAllChapterChunks();
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.preloaderDone = preloaderDone ? '1' : '0';
    }
    if (!preloaderDone) return;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('portfolio:preloader-done'));
    }
    prefetchAllChapterChunks();

    void import('./three/gltfTransitionScenes')
      .then(({ preloadChapterAssets, startIdleAssetPreload }) => {
        for (let i = 0; i < ACTS.length; i += 1) {
          preloadChapterAssets(i);
        }
        startIdleAssetPreload(0);
      })
      .catch(() => undefined);
  }, [preloaderDone]);

  // Continuous Wheel, Touch, Keyboard, Hash & Custom Timeline Events
  useEffect(() => {
    const advanceGlobalBy = (deltaProgress: number) => {
      if (!preloaderDone) return;
      const nextTarget = clamp01(targetGlobalRef.current + deltaProgress);
      if (nextTarget === targetGlobalRef.current) return;
      targetGlobalRef.current = nextTarget;
      if (prefersReducedMotionRef.current) {
        currentGlobalRef.current = nextTarget;
        applyTimelineAt(nextTarget);
      } else {
        wakeScrubLoopRef.current();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('dialog[open], [data-lenis-prevent]')) return;
      if (!preloaderDone) return;
      e.preventDefault();

      const pixelDelta =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
            ? e.deltaY * window.innerHeight
            : e.deltaY;
      advanceGlobalBy(pixelDelta / TOTAL_WHEEL_SPAN);
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };
    const handleTouchMove = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('dialog[open], [data-lenis-prevent]')) return;
      if (!preloaderDone) return;
      e.preventDefault();
      const currentY = e.touches[0]?.clientY ?? touchStartY;
      const dy = (touchStartY - currentY) * 2.4;
      touchStartY = currentY;
      advanceGlobalBy(dy / TOTAL_WHEEL_SPAN);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!preloaderDone || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        advanceGlobalBy(0.015);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        advanceGlobalBy(-0.015);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        advanceGlobalBy(0.05);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        advanceGlobalBy(-0.05);
      } else if (e.key === 'Home') {
        e.preventDefault();
        seekGlobalProgress(0, { syncHash: true });
      } else if (e.key === 'End') {
        e.preventDefault();
        seekGlobalProgress(1, { syncHash: true });
      }
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';
      const targetId = href.replace(/^#/, '');
      if (isChapterId(targetId)) {
        event.preventDefault();
        navigateToAct(CHAPTER_TO_ACT[targetId], 0, { syncHash: true });
      }
    };

    const handleHashChange = () => {
      const targetId = window.location.hash.replace(/^#/, '');
      if (isChapterId(targetId)) {
        const targetIdx = CHAPTER_TO_ACT[targetId];
        if (targetIdx !== activeSlideRef.current) {
          navigateToAct(targetIdx, 0, { syncHash: false });
        }
      }
    };

    const handleSetSlideProgress = (event: Event) => {
      const detail = (event as CustomEvent<{ progress?: number; immediate?: boolean }>).detail;
      if (typeof detail?.progress === 'number' && Number.isFinite(detail.progress)) {
        const destGlobal = computeGlobalFromActLocal(activeSlideRef.current, detail.progress);
        seekGlobalProgress(destGlobal, { immediate: detail.immediate, syncHash: false });
      }
    };

    const handleNavigateSlide = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          chapter?: ChapterId;
          slideIndex?: number;
          progress?: number;
          immediate?: boolean;
        }>
      ).detail;
      if (!detail) return;
      const progress =
        typeof detail.progress === 'number' && Number.isFinite(detail.progress)
          ? detail.progress
          : 0;
      if (detail.chapter && isChapterId(detail.chapter)) {
        navigateToAct(CHAPTER_TO_ACT[detail.chapter], progress, {
          immediate: detail.immediate,
          syncHash: true,
        });
      } else if (typeof detail.slideIndex === 'number' && Number.isFinite(detail.slideIndex)) {
        navigateToAct(detail.slideIndex, progress, {
          immediate: detail.immediate,
          syncHash: true,
        });
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashChange);
    document.addEventListener('click', handleDocumentClick, true);
    window.addEventListener('portfolio:set-slide-progress', handleSetSlideProgress);
    window.addEventListener('portfolio:navigate-slide', handleNavigateSlide);

    const win = window as Window & {
      __PORTFOLIO_TIMELINE__?: {
        getState: () => {
          globalProgress: number;
          targetGlobalProgress: number;
          activeSlide: number;
          activeChapter: ChapterId;
          acts: readonly ActTimeline[];
        };
        seekGlobal: (g: number, immediate?: boolean) => void;
        seekActLocal: (actIndex: number, localProgress: number, immediate?: boolean) => void;
      };
    };
    win.__PORTFOLIO_TIMELINE__ = {
      getState: () => ({
        globalProgress: currentGlobalRef.current,
        targetGlobalProgress: targetGlobalRef.current,
        activeSlide: activeSlideRef.current,
        activeChapter: ACTS[activeSlideRef.current]?.id ?? 'prologue',
        acts: ACTS,
      }),
      seekGlobal: (g: number, immediate = true) => {
        seekGlobalProgress(g, { immediate, syncHash: false });
      },
      seekActLocal: (actIndex: number, localProgress: number, immediate = true) => {
        const clampedIdx = Math.max(0, Math.min(ACTS.length - 1, Math.round(actIndex)));
        seekGlobalProgress(computeGlobalFromActLocal(clampedIdx, localProgress), {
          immediate,
          syncHash: false,
        });
      },
    };

    return () => {
      delete win.__PORTFOLIO_TIMELINE__;
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
      document.removeEventListener('click', handleDocumentClick, true);
      window.removeEventListener('portfolio:set-slide-progress', handleSetSlideProgress);
      window.removeEventListener('portfolio:navigate-slide', handleNavigateSlide);
    };
  }, [preloaderDone, applyTimelineAt, navigateToAct, seekGlobalProgress]);

  const slideNodes = useMemo(
    () => [
      <HeroSection key="prologue" preloaderDone={preloaderDone} />,
      <ChapterBattleground key="battleground" />,
      <ChapterSkills key="skills" />,
      <ChapterArsenal key="projects" />,
      <FooterSection key="contact" />,
    ],
    [preloaderDone],
  );

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#111113] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <BootPreloader
        done={preloaderDone}
        onComplete={() => {
          seekGlobalProgress(0, { immediate: true, syncHash: true });
          setPreloaderDone(true);
        }}
        onPreloadReady={handlePreloadReady}
        onAssetsPreloaded={() => setStagesReadyToMount(true)}
      />

      <Navbar activeSection={activeSection} onNavigate={navigateToChapter} />

      <main
        id="main-content"
        tabIndex={-1}
        className="relative h-dvh w-full overflow-hidden bg-[#111113]"
      >
        {slideNodes.map((node, index) => {
          const act = ACTS[index];
          return (
            <div
              key={act?.id ?? index}
              ref={(el) => {
                slideRefs.current[index] = el;
                if (el && act && !cachedDomStateRef.current[index]) {
                  const g = currentGlobalRef.current;
                  const dominant = resolveDominantAct(g);
                  const inWake =
                    (index === 0 ? true : g >= act.start - WAKE_MARGIN) &&
                    (index === ACTS.length - 1 ? true : g <= act.end + WAKE_MARGIN);
                  const isDom = index === dominant;
                  let op = 0;
                  if (inWake) {
                    if (index === 0) op = 1;
                    else if (g <= act.start) op = 0;
                    else if (g >= act.start + OVERLAP) op = 1;
                    else op = smootherstep((g - act.start) / OVERLAP);
                  }
                  const activeStr = inWake ? '1' : '0';
                  const visStr = inWake ? 'visible' : 'hidden';
                  const opStr = op <= 0.0001 ? '0' : op >= 0.9999 ? '1' : op.toFixed(4);
                  const progStr = computeActLocalProgress(index, g).toFixed(4);
                  const peStr = isDom ? 'auto' : 'none';
                  el.dataset.slideActive = activeStr;
                  el.dataset.slideProgress = progStr;
                  el.style.visibility = visStr;
                  el.style.opacity = opStr;
                  el.style.pointerEvents = peStr;
                  el.inert = !isDom;
                  cachedDomStateRef.current[index] = {
                    active: activeStr,
                    visibility: visStr,
                    opacity: opStr,
                    progress: progStr,
                    pointerEvents: peStr,
                    inert: !isDom,
                  };
                }
              }}
              style={{
                zIndex: 10 + index,
                backgroundColor: act?.fallbackBg ?? '#111113',
                transition: 'none',
              }}
              data-chapter-id={act?.id ?? ''}
              className="slide-stage-host fixed inset-0 h-dvh w-full overflow-hidden will-change-[opacity]"
            >
              {stagesReadyToMount || preloaderDone ? <Suspense fallback={null}>{node}</Suspense> : null}
            </div>
          );
        })}
      </main>
    </div>
  );
}

export function App() {
  return (
    <PreferencesProvider>
      <MotionConfig reducedMotion="user">
        <PortfolioShell />
      </MotionConfig>
    </PreferencesProvider>
  );
}

export default App;
