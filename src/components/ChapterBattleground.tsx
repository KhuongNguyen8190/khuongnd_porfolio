import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import { ALI_CORP_META, ALI_PILLARS } from '../data/cvData';
import {
  createDesktopZoomScene,
  type DesktopZoomAnchor,
} from '../three/desktopZoomScene';
import { mountPinnedStage, range01, smootherstep } from '../three/pinnedStage';
import {
  applyEyebrowReveal,
  applyHeadlineMaskReveal,
  applyStaggerReveal,
  clampSafeZone,
  dampAnchor,
} from '../three/textChoreography';
import { BattlegroundStage } from './BattlegroundStage';

export interface ChapterBattlegroundProps {
  onActiveBeatChange?: (index: number) => void;
}

const TOTAL_PILLARS = ALI_PILLARS.length;
const PILLAR_REVEAL_STARTS = [0.48, 0.54, 0.6] as const;

export function ChapterBattleground({
  onActiveBeatChange,
}: ChapterBattlegroundProps = {}) {
  const { t, pick } = usePreferences();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);

  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const eyebrowLineRef = useRef<HTMLSpanElement | null>(null);
  const headlineLine1Ref = useRef<HTMLHeadingElement | null>(null);
  const headlineLine2Ref = useRef<HTMLParagraphElement | null>(null);
  const metaRailRef = useRef<HTMLDivElement | null>(null);
  const pillarRefs = useRef<(HTMLLIElement | null)[]>([]);

  const tetherSvgRef = useRef<SVGSVGElement | null>(null);
  const tetherPathRef = useRef<SVGPolylineElement | null>(null);
  const tetherNodeRef = useRef<SVGCircleElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const onActiveBeatChangeRef = useRef(onActiveBeatChange);

  const rawAnchorRef = useRef<DesktopZoomAnchor>({
    screenXPct: 52,
    screenYPct: 48,
    zoomT: 0,
  });
  const smoothAnchorRef = useRef({ x: 52, y: 48 });
  const lastFrameTimeRef = useRef(0);

  useEffect(() => {
    onActiveBeatChangeRef.current = onActiveBeatChange;
  }, [onActiveBeatChange]);

  const handleAnchor = useCallback((anchor: DesktopZoomAnchor) => {
    rawAnchorRef.current = anchor;
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    lastFrameTimeRef.current = 0;

    return mountPinnedStage({
      canvas,
      section,
      shadows: true,
      smoothing: 10,
      create: (ctx) => createDesktopZoomScene(ctx, handleAnchor),
      onProgress: (p) => {
        const now = performance.now();
        const dt =
          lastFrameTimeRef.current === 0
            ? 1 / 60
            : Math.min((now - lastFrameTimeRef.current) / 1000, 0.05);
        lastFrameTimeRef.current = now;

        const isDesktop = window.innerWidth >= 768;
        const targetX = clampSafeZone(rawAnchorRef.current.screenXPct, 18, 82);
        const targetY = clampSafeZone(rawAnchorRef.current.screenYPct, 20, 80);

        smoothAnchorRef.current.x = dampAnchor(smoothAnchorRef.current.x, targetX, 7.5, dt);
        smoothAnchorRef.current.y = dampAnchor(smoothAnchorRef.current.y, targetY, 7.5, dt);

        const driftX = isDesktop
          ? clampSafeZone((smoothAnchorRef.current.x - 50) * 0.24, -12, 12)
          : 0;
        const driftY = isDesktop
          ? clampSafeZone((smoothAnchorRef.current.y - 50) * 0.2, -10, 10)
          : 0;

        // 1. Localized dark editorial scrim dims 3D workstation monitor cleanly as copy enters and clears before next act
        if (scrimRef.current) {
          const scrimIn = smootherstep(range01(p, 0.28, 0.42));
          const scrimOut = 1 - smootherstep(range01(p, 0.89, 0.95));
          scrimRef.current.style.opacity = (scrimIn * scrimOut).toFixed(3);
        }

        // 2. Sequential editorial reveal (after full 3D establishing hold & screen zoom): 100% done at 0.68 -> Dwell [0.68..0.89]
        applyEyebrowReveal(eyebrowRef.current, eyebrowLineRef.current, p, 0.3, 0.39, {
          exitStart: 0.89,
          exitEnd: 0.95,
          driftX: driftX * 0.65,
          driftY: driftY * 0.65,
        });
        applyHeadlineMaskReveal(headlineLine1Ref.current, p, 0.35, 0.44, {
          offsetY: 26,
          exitStart: 0.89,
          exitEnd: 0.95,
          driftX: driftX * 0.85,
          driftY: driftY * 0.85,
        });
        applyHeadlineMaskReveal(headlineLine2Ref.current, p, 0.4, 0.49, {
          offsetY: 20,
          exitStart: 0.89,
          exitEnd: 0.95,
          driftX: driftX * 0.85,
          driftY: driftY * 0.85,
        });
        applyStaggerReveal(metaRailRef.current, p, 0.44, 0.53, {
          offsetY: 18,
          exitStart: 0.89,
          exitEnd: 0.95,
          driftX: driftX * 0.75,
          driftY: driftY * 0.75,
          interactive: true,
        });

        // 3. Three achievement pillars reveal sequentially with 0.06 scroll stagger -> Settled Dwell at 0.68
        PILLAR_REVEAL_STARTS.forEach((startP, idx) => {
          const depthFactor = 0.9 + idx * 0.14;
          applyStaggerReveal(pillarRefs.current[idx] ?? null, p, startP, startP + 0.08, {
            offsetX: isDesktop ? 16 : 0,
            offsetY: 18,
            exitStart: 0.89,
            exitEnd: 0.95,
            driftX: driftX * depthFactor,
            driftY: driftY * depthFactor,
            interactive: true,
          });
        });

        // 4. Delicate hairline SVG tether linking projected 3D monitor anchor to editorial header
        if (tetherSvgRef.current && tetherPathRef.current && tetherNodeRef.current) {
          const tetherIn = smootherstep(range01(p, 0.3, 0.44));
          const tetherOut = 1 - smootherstep(range01(p, 0.88, 0.94));
          const tetherAlpha = isDesktop ? tetherIn * tetherOut * 0.42 : 0;
          tetherSvgRef.current.style.opacity = tetherAlpha.toFixed(3);
          if (tetherAlpha > 0.01) {
            const ax = clampSafeZone(smoothAnchorRef.current.x, 38, 72);
            const ay = clampSafeZone(smoothAnchorRef.current.y, 24, 72);
            const elbowX = clampSafeZone(ax - 8, 28, 60);
            const targetEdgeX = 42;
            const targetEdgeY = 34;
            tetherPathRef.current.setAttribute(
              'points',
              `${targetEdgeX.toFixed(1)},${targetEdgeY.toFixed(1)} ${elbowX.toFixed(1)},${targetEdgeY.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`,
            );
            tetherNodeRef.current.setAttribute('cx', ax.toFixed(1));
            tetherNodeRef.current.setAttribute('cy', ay.toFixed(1));
          }
        }

        // 5. Sync active pillar index cleanly WITHOUT calling parent callback inside React state updater
        const pillarProgress = range01(p, 0.5, 0.82);
        const nextIdx = Math.min(
          TOTAL_PILLARS - 1,
          Math.floor(pillarProgress * TOTAL_PILLARS),
        );
        if (nextIdx !== activeIndexRef.current) {
          activeIndexRef.current = nextIdx;
          setActiveIndex(nextIdx);
          onActiveBeatChangeRef.current?.(nextIdx);
        }
      },
    });
  }, [prefersReducedMotion, handleAnchor]);

  const handleSelectPillar = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_PILLARS - 1, index));
      if (clamped !== activeIndexRef.current) {
        activeIndexRef.current = clamped;
        setActiveIndex(clamped);
        onActiveBeatChangeRef.current?.(clamped);
      }

      if (!sectionRef.current || prefersReducedMotion) return;
      const targetP = 0.54 + (clamped / Math.max(1, TOTAL_PILLARS - 1)) * 0.26;
      if (sectionRef.current.closest('[data-slide-progress]')) {
        window.dispatchEvent(
          new CustomEvent('portfolio:set-slide-progress', { detail: { progress: targetP } }),
        );
        return;
      }
      const rect = sectionRef.current.getBoundingClientRect();
      const sectionTop = rect.top + window.scrollY;
      const totalScrollable = Math.max(1, sectionRef.current.offsetHeight - window.innerHeight);
      const targetTop = Math.max(0, sectionTop + targetP * totalScrollable);
      window.dispatchEvent(new CustomEvent('portfolio:scroll-to', { detail: { top: targetTop } }));
    },
    [prefersReducedMotion],
  );

  const hiddenInit = prefersReducedMotion
    ? undefined
    : ({ opacity: 0 } as const);
  const hiddenInteractiveInit = prefersReducedMotion
    ? undefined
    : ({ opacity: 0, pointerEvents: 'none' } as const);

  const editorialContent = (
    <div className="relative z-20 mx-auto flex max-h-full w-full max-w-6xl items-start overflow-y-auto px-4 py-2 sm:px-6 lg:h-full lg:items-center lg:overflow-visible lg:py-0 lg:px-8">
      <div className="grid w-full grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left Column (5 cols): Anchored Identity Header & Minimal Architectural Metric Rail */}
        <div className="space-y-4 lg:col-span-5">
          <div
            ref={eyebrowRef}
            style={hiddenInit}
            className="flex items-center gap-3 will-change-[transform,opacity]"
          >
            <span className="editorial-eyebrow shrink-0 font-semibold text-[#5EEAD4]">
              {t.battleground.chapterEyebrow}
            </span>
            <span
              ref={eyebrowLineRef}
              aria-hidden="true"
              className="h-px flex-1 bg-[#2DD4BF]/50 will-change-[transform,opacity]"
            />
          </div>

          <div className="space-y-2.5">
            <h2
              ref={headlineLine1Ref}
              style={hiddenInit}
              className="editorial-display text-3xl font-extrabold text-[#F7F6F2] will-change-[transform,opacity] sm:text-4xl lg:text-[2.75rem]"
            >
              {pick(ALI_CORP_META.company)}
            </h2>

            <p
              ref={headlineLine2Ref}
              style={hiddenInit}
              className="font-mono text-xs leading-relaxed font-medium tracking-[0.04em] text-[#CBD5E1] will-change-[transform,opacity] sm:text-[13px]"
            >
              {t.battleground.subtitle}
            </p>
          </div>

          <div
            ref={metaRailRef}
            style={hiddenInteractiveInit}
            className="pt-1 will-change-[transform,opacity]"
          >
            <BattlegroundStage
              pillars={ALI_PILLARS}
              activeIndex={activeIndex}
              onSelectPillar={handleSelectPillar}
            />
          </div>
        </div>

        {/* Right Column (7 cols): Asymmetric Stacked Indexed Editorial List (01 / 02 / 03) */}
        <div className="lg:col-span-7">
          <ol role="list" className="divide-y divide-white/14 border-y border-white/14">
            {ALI_PILLARS.map((pillar, index) => {
              const isActive = index === activeIndex;
              return (
                <li
                  key={pillar.id}
                  ref={(el) => {
                    pillarRefs.current[index] = el;
                  }}
                  style={hiddenInteractiveInit}
                  data-pillar-index={index}
                  className="will-change-[transform,opacity]"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectPillar(index)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`group relative block w-full cursor-pointer py-3.5 pl-4 pr-3 text-left transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2DD4BF] sm:py-4 sm:pl-5 sm:pr-4 ${
                      isActive
                        ? 'bg-[#2DD4BF]/[0.06]'
                        : 'bg-transparent hover:bg-white/[0.03]'
                    }`}
                  >
                    {/* Active 2px left architectural accent rule */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[2px] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive ? 'bg-[#2DD4BF]' : 'bg-transparent group-hover:bg-white/30'
                      }`}
                    />

                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`font-mono text-xs font-bold tracking-[0.14em] tabular-nums transition-colors duration-200 ${
                            isActive ? 'text-[#5EEAD4]' : 'text-[#B4BCCB]'
                          }`}
                        >
                          {pillar.index}
                        </span>
                        <h3 className="font-display text-base font-bold tracking-tight text-[#F7F6F2] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 sm:text-lg">
                          {pick(pillar.title)}
                        </h3>
                      </div>

                      <span
                        className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.06em] tabular-nums transition-colors duration-200 ${
                          isActive
                            ? 'border-[#2DD4BF]/40 bg-[#0F766E]/25 text-[#5EEAD4]'
                            : 'border-white/14 bg-white/[0.04] text-[#CBD5E1]'
                        }`}
                      >
                        {pillar.metric}
                      </span>
                    </div>

                    <p className="mt-1.5 pl-7 text-xs leading-relaxed text-[#D8DEE9] sm:text-[13.5px]">
                      {pick(pillar.summary)}
                    </p>

                    <ul
                      role="list"
                      className="mt-2.5 flex flex-wrap gap-1.5 pl-7"
                    >
                      {pillar.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-[4px] border border-white/16 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.05em] text-[#E2E8F0]"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );

  if (prefersReducedMotion) {
    return (
      <section
        id="battleground"
        aria-label={t.battleground.title}
        className="relative z-10 flex h-dvh w-full scroll-mt-16 items-center overflow-y-auto bg-[#111113] pt-16 pb-6 text-[#F7F6F2]"
      >
        {editorialContent}
      </section>
    );
  }

  return (
    <section
      id="battleground"
      ref={sectionRef}
      aria-label={t.battleground.title}
      className="relative z-10 h-dvh w-full scroll-mt-16 bg-[#111113] text-[#F7F6F2]"
    >
      <div className="relative flex h-dvh w-full items-center overflow-hidden pt-16 pb-4">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full will-change-[opacity]"
        />

        {/* Localized dark editorial scrim for WCAG AA+ legibility over the 3D workstation */}
        <div
          ref={scrimRef}
          aria-hidden="true"
          style={{
            opacity: 0,
            background:
              'linear-gradient(100deg, rgba(17, 17, 19, 0.92) 0%, rgba(17, 17, 19, 0.84) 55%, rgba(17, 17, 19, 0.90) 100%)',
          }}
          className="pointer-events-none absolute inset-0 z-10 will-change-[opacity]"
        />

        {/* Delicate hairline SVG tether anchoring copy to the 3D workstation monitor */}
        <svg
          ref={tetherSvgRef}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-15 hidden h-full w-full will-change-[opacity] md:block"
        >
          <polyline
            ref={tetherPathRef}
            points="42,34 46,34 52,48"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="0.16"
            strokeDasharray="0.7 0.7"
          />
          <circle
            ref={tetherNodeRef}
            cx="52"
            cy="48"
            r="0.45"
            fill="#5EEAD4"
          />
        </svg>

        {editorialContent}
      </div>
    </section>
  );
}

export default ChapterBattleground;
