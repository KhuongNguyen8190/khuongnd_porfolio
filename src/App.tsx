import { MotionConfig, useReducedMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BootPreloader } from './components/BootPreloader';
import { Navbar } from './components/Navbar';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext';
import { SECTION_IDS, type ChapterId } from './types/portfolio';

const loadScrollyWebGLCanvas = () => import('./components/ScrollyWebGLCanvas');
const loadHeroSection = () => import('./components/HeroSection');
const loadChapterBattleground = () => import('./components/ChapterBattleground');
const loadChapterSkills = () => import('./components/ChapterSkills');
const loadChapterArsenal = () => import('./components/ChapterArsenal');
const loadFooterSection = () => import('./components/FooterSection');

const ScrollyWebGLCanvas = lazy(loadScrollyWebGLCanvas);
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

interface SlideMeta {
  id: ChapterId;
  chapter: ChapterId;
  hasScrub: boolean;
  wheelSpan: number;
}

const SLIDES: SlideMeta[] = [
  { id: 'prologue', chapter: 'prologue', hasScrub: true, wheelSpan: 2000 },
  { id: 'battleground', chapter: 'battleground', hasScrub: true, wheelSpan: 1500 },
  { id: 'skills', chapter: 'skills', hasScrub: true, wheelSpan: 2400 },
  { id: 'projects', chapter: 'projects', hasScrub: true, wheelSpan: 3100 },
  { id: 'contact', chapter: 'contact', hasScrub: true, wheelSpan: 1800 },
];

const CHAPTER_TO_SLIDE: Record<ChapterId, number> = {
  prologue: 0,
  battleground: 1,
  skills: 2,
  projects: 3,
  contact: 4,
};

function isChapterId(value: string): value is ChapterId {
  return (SECTION_IDS as readonly string[]).includes(value);
}

function resolveInitialSlide(): number {
  if (typeof window === 'undefined') return 0;
  const hashId = window.location.hash.replace(/^#/, '');
  if (isChapterId(hashId)) {
    return CHAPTER_TO_SLIDE[hashId];
  }
  return 0;
}

interface GoToSlideOptions {
  immediate?: boolean;
  syncHash?: boolean;
}

function PortfolioShell() {
  const { t } = usePreferences();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeSlide, setActiveSlide] = useState<number>(resolveInitialSlide);
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [aiopsSimPhase, setAiopsSimPhase] = useState<'idle' | 'triaging' | 'resolved'>('idle');
  const [hoveredProjectIndex, setHoveredProjectIndex] = useState<number | null>(null);

  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeSlideRef = useRef(activeSlide);
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const transitionLockUntilRef = useRef(0);
  const edgeAccumRef = useRef(0);

  const activeSection: ChapterId = SLIDES[activeSlide]?.chapter ?? 'prologue';

  const syncSlideDom = useCallback((slideIdx: number, progress: number) => {
    const host = slideRefs.current[slideIdx];
    if (host) {
      host.dataset.slideProgress = progress.toFixed(4);
    }
  }, []);

  const syncActiveFlags = useCallback((nextIdx: number) => {
    slideRefs.current.forEach((host, idx) => {
      if (!host) return;
      const isNowActive = idx === nextIdx;
      host.dataset.slideActive = isNowActive ? '1' : '0';
      host.inert = !isNowActive;
    });
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number, initialProgress = 0, options?: GoToSlideOptions) => {
      const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIndex));
      const clampedProgress = Math.max(0, Math.min(1, initialProgress));
      const immediate = Boolean(options?.immediate);
      const syncHash = options?.syncHash !== false;

      edgeAccumRef.current = 0;
      transitionLockUntilRef.current = immediate ? 0 : performance.now() + 480;
      targetProgressRef.current = clampedProgress;
      currentProgressRef.current = clampedProgress;
      syncSlideDom(clamped, clampedProgress);

      if (syncHash && typeof window !== 'undefined') {
        const targetId = SLIDES[clamped]?.id;
        if (targetId && window.location.hash !== `#${targetId}`) {
          try {
            window.history.replaceState(null, '', `#${targetId}`);
          } catch {
            // Ignore history restrictions in sandboxed frames
          }
        }
      }

      if (clamped === activeSlideRef.current) {
        syncActiveFlags(clamped);
        return;
      }

      activeSlideRef.current = clamped;
      syncActiveFlags(clamped);
      setActiveSlide(clamped);
    },
    [syncActiveFlags, syncSlideDom],
  );

  const navigateToChapter = useCallback(
    (chapter: ChapterId) => {
      const targetSlide = CHAPTER_TO_SLIDE[chapter];
      if (typeof targetSlide === 'number') {
        goToSlide(targetSlide, 0, { immediate: true, syncHash: true });
      }
    },
    [goToSlide],
  );

  // Demand-driven 120fps rAF loop for virtual slide scrubbing (zero idle CPU, zero React re-renders)
  const wakeScrubLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      rafId = 0;
      const dt = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const idx = activeSlideRef.current;
      const target = targetProgressRef.current;
      const curr = currentProgressRef.current;
      const next = curr + (target - curr) * (1 - Math.exp(-12 * dt));
      const snapped = Math.abs(target - next) < 0.0002 ? target : next;

      if (snapped !== curr) {
        currentProgressRef.current = snapped;
        syncSlideDom(idx, snapped);
      }

      if (Math.abs(targetProgressRef.current - currentProgressRef.current) >= 0.0002) {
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
  }, [syncSlideDom]);

  // Prefetch next chapter JS chunks & warm 3D GLB/texture caches for instant chapter transitions
  const handlePreloadReady = useCallback(() => {
    void loadScrollyWebGLCanvas().catch(() => undefined);
    prefetchChapterChunk(activeSlideRef.current);
    prefetchChapterChunk(activeSlideRef.current + 1);
  }, []);

  useEffect(() => {
    if (!preloaderDone) return;
    prefetchChapterChunk(activeSlide);
    prefetchChapterChunk(activeSlide + 1);
    prefetchChapterChunk(activeSlide - 1);

    void import('./three/gltfTransitionScenes')
      .then(({ preloadChapterAssets, startIdleAssetPreload }) => {
        preloadChapterAssets(activeSlide);
        if (activeSlide + 1 < SLIDES.length) {
          preloadChapterAssets(activeSlide + 1);
        }
        startIdleAssetPreload(activeSlide);
      })
      .catch(() => undefined);
  }, [preloaderDone, activeSlide]);

  // Wheel, Touch, Keyboard, Hash & Custom Slide Navigation
  useEffect(() => {
    const advanceByDelta = (deltaY: number) => {
      if (!preloaderDone) return;
      const now = performance.now();
      if (now < transitionLockUntilRef.current) return;

      const idx = activeSlideRef.current;
      const meta = SLIDES[idx];
      if (!meta) return;

      if (!meta.hasScrub) {
        edgeAccumRef.current += deltaY;
        if (edgeAccumRef.current > 45 && idx < SLIDES.length - 1) {
          goToSlide(idx + 1, 0);
        } else if (edgeAccumRef.current < -45 && idx > 0) {
          const prevMeta = SLIDES[idx - 1];
          goToSlide(idx - 1, prevMeta?.hasScrub ? 1 : 0);
        }
        return;
      }

      const step = deltaY / meta.wheelSpan;
      const nextTarget = targetProgressRef.current + step;

      if (nextTarget > 1) {
        targetProgressRef.current = 1;
        wakeScrubLoopRef.current();
        edgeAccumRef.current += deltaY;
        if (currentProgressRef.current > 0.96 && edgeAccumRef.current > 70 && idx < SLIDES.length - 1) {
          goToSlide(idx + 1, 0);
        }
      } else if (nextTarget < 0) {
        targetProgressRef.current = 0;
        wakeScrubLoopRef.current();
        edgeAccumRef.current += deltaY;
        if (currentProgressRef.current < 0.04 && edgeAccumRef.current < -70 && idx > 0) {
          const prevMeta = SLIDES[idx - 1];
          goToSlide(idx - 1, prevMeta?.hasScrub ? 1 : 0);
        }
      } else {
        edgeAccumRef.current = 0;
        targetProgressRef.current = nextTarget;
        wakeScrubLoopRef.current();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('dialog[open], [data-lenis-prevent]')) return;
      e.preventDefault();
      advanceByDelta(e.deltaY);
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };
    const handleTouchMove = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('dialog[open], [data-lenis-prevent]')) return;
      e.preventDefault();
      const currentY = e.touches[0]?.clientY ?? touchStartY;
      const dy = (touchStartY - currentY) * 2.2;
      touchStartY = currentY;
      advanceByDelta(dy);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!preloaderDone) return;
      if (document.querySelector('dialog[open]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const idx = activeSlideRef.current;
        const meta = SLIDES[idx];
        if (meta?.hasScrub && targetProgressRef.current < 0.98) {
          targetProgressRef.current = Math.min(1, targetProgressRef.current + 0.16);
          wakeScrubLoopRef.current();
        } else if (idx < SLIDES.length - 1) {
          goToSlide(idx + 1, 0);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const idx = activeSlideRef.current;
        const meta = SLIDES[idx];
        if (meta?.hasScrub && targetProgressRef.current > 0.02) {
          targetProgressRef.current = Math.max(0, targetProgressRef.current - 0.16);
          wakeScrubLoopRef.current();
        } else if (idx > 0) {
          const prevMeta = SLIDES[idx - 1];
          goToSlide(idx - 1, prevMeta?.hasScrub ? 1 : 0);
        }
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
        const targetSlide = CHAPTER_TO_SLIDE[targetId];
        goToSlide(targetSlide, 0, { immediate: true, syncHash: true });
      }
    };

    const handleHashChange = () => {
      const targetId = window.location.hash.replace(/^#/, '');
      if (isChapterId(targetId)) {
        goToSlide(CHAPTER_TO_SLIDE[targetId], 0, { immediate: true, syncHash: false });
      }
    };

    const handleSetSlideProgress = (event: Event) => {
      const detail = (event as CustomEvent<{ progress?: number; immediate?: boolean }>).detail;
      if (typeof detail?.progress === 'number' && Number.isFinite(detail.progress)) {
        const clamped = Math.max(0, Math.min(1, detail.progress));
        edgeAccumRef.current = 0;
        targetProgressRef.current = clamped;
        if (detail.immediate) {
          currentProgressRef.current = clamped;
          syncSlideDom(activeSlideRef.current, clamped);
        } else {
          wakeScrubLoopRef.current();
        }
      }
    };

    const handleNavigateSlide = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          chapter?: ChapterId;
          slideIndex?: number;
          progress?: number;
        }>
      ).detail;
      if (!detail) return;
      const progress = typeof detail.progress === 'number' && Number.isFinite(detail.progress) ? detail.progress : 0;
      if (detail.chapter && isChapterId(detail.chapter)) {
        goToSlide(CHAPTER_TO_SLIDE[detail.chapter], progress, { immediate: true, syncHash: true });
      } else if (typeof detail.slideIndex === 'number' && Number.isFinite(detail.slideIndex)) {
        goToSlide(detail.slideIndex, progress, { immediate: true, syncHash: true });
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

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
      document.removeEventListener('click', handleDocumentClick, true);
      window.removeEventListener('portfolio:set-slide-progress', handleSetSlideProgress);
      window.removeEventListener('portfolio:navigate-slide', handleNavigateSlide);
    };
  }, [preloaderDone, goToSlide, syncSlideDom]);

  const slideNodes = useMemo(
    () => [
      <HeroSection key="prologue" preloaderDone={preloaderDone} />,
      <ChapterBattleground key="battleground" onActiveBeatChange={setActiveBeatIndex} />,
      <ChapterSkills key="skills" onSimPhaseChange={setAiopsSimPhase} />,
      <ChapterArsenal key="projects" onHoverProject={setHoveredProjectIndex} />,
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
        onComplete={() => setPreloaderDone(true)}
        onPreloadReady={handlePreloadReady}
      />

      {preloaderDone && (
        <Suspense fallback={null}>
          <ScrollyWebGLCanvas
            activeSection={activeSection}
            sceneState={{
              activeChapter: activeSection,
              activeBeatIndex,
              aiopsSimPhase,
              hoveredProjectIndex,
              preloaderDone,
            }}
          />
        </Suspense>
      )}

      <Navbar activeSection={activeSection} onNavigate={navigateToChapter} />

      <main id="main-content" tabIndex={-1} className="relative h-dvh w-full overflow-hidden">
        {slideNodes.map((node, index) => {
          const isActive = index === activeSlide;
          return (
            <div
              key={SLIDES[index]?.id ?? index}
              ref={(el) => {
                slideRefs.current[index] = el;
                if (el) {
                  el.dataset.slideActive = isActive ? '1' : '0';
                  el.inert = !isActive;
                  if (el.dataset.slideProgress === undefined) {
                    el.dataset.slideProgress = '0';
                  }
                }
              }}
              aria-hidden={!isActive}
              style={{
                opacity: isActive ? 1 : 0,
                transform: prefersReducedMotion ? 'none' : isActive ? 'scale(1)' : 'scale(1.02)',
                zIndex: isActive ? 20 : 10,
                pointerEvents: isActive ? 'auto' : 'none',
              }}
              className="slide-stage-host fixed inset-0 h-dvh w-full overflow-hidden will-change-[transform,opacity]"
            >
              {preloaderDone && isActive ? <Suspense fallback={null}>{node}</Suspense> : null}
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
