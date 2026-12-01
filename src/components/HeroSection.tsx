import { ArrowRight, ExternalLink, Pause, Play } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import { HERO_METRICS, PROFILE } from '../data/cvData';
import { PORTFOLIO_PROJECTS } from '../data/githubProjects';
import {
  createBugattiHighwayScene,
  HIGHWAY_END_BG,
  type HighwayAnchorState,
} from '../three/bugattiHighwayScene';
import {
  mountPinnedStage,
  type PinnedStageContext,
  range01,
  smootherstep,
} from '../three/pinnedStage';
import {
  applyEyebrowReveal,
  applyHeadlineMaskReveal,
  applyStaggerReveal,
  clampSafeZone,
  dampAnchor,
} from '../three/textChoreography';
import { HeroCommandDeckArt, SpotlightTiltCard } from './TechLayerArt';

function formatMetricFrame(id: string, value: string, t: number): string {
  const eased = 1 - Math.pow(1 - t, 3);
  switch (id) {
    case 'fullstack-products':
      return `${Math.max(1, Math.round(4 * eased))}`;
    case 'live-demos':
      return `${Math.max(1, Math.round(3 * eased))}`;
    case 'pagespeed-cwv':
      return `${Math.round(90 * eased)}+`;
    case 'prod-sla':
      return `${(99.9 * eased).toFixed(1)}%`;
    default:
      return value;
  }
}

function AnimatedMetricValue({
  id,
  value,
  preloaderDone,
  reducedMotion,
}: {
  id: string;
  value: string;
  preloaderDone: boolean;
  reducedMotion: boolean;
}) {
  const [frameText, setFrameText] = useState<string | null>(null);

  useEffect(() => {
    if (reducedMotion || !preloaderDone) return undefined;

    let rafId = 0;
    const duration = 1250;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      if (progress >= 1) {
        setFrameText(value);
        return;
      }
      setFrameText(formatMetricFrame(id, value, progress));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [id, value, preloaderDone, reducedMotion]);

  const display = reducedMotion || !preloaderDone ? value : (frameText ?? value);

  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{display}</span>
    </>
  );
}

const SHOWCASE_SLIDES = PORTFOLIO_PROJECTS.filter((project) => Boolean(project.liveDemoUrl));
const AVATAR_LOCAL_SRC = '/images/avatar.jpg';
const AVATAR_GITHUB_FALLBACK = 'https://avatars.githubusercontent.com/u/143570794?v=4';

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  );
}

export interface HeroSectionProps {
  preloaderDone?: boolean;
}

export function HeroSection({ preloaderDone = true }: HeroSectionProps = {}) {
  const { lang, t, pick } = usePreferences();
  const [avatarSrc, setAvatarSrc] = useState(AVATAR_LOCAL_SRC);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isShowcasePaused, setIsShowcasePaused] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Opening 3D-tethered telemetry anchor & scroll prompt (visible at p = 0, fades softly as choreography opens)
  const telemetryPillRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const tetherLineRef = useRef<SVGLineElement | null>(null);
  const tetherOuterRef = useRef<SVGCircleElement | null>(null);
  const tetherDotRef = useRef<SVGCircleElement | null>(null);

  // Sequential editorial reveal refs (0 React re-renders during scroll)
  const leftScrimRef = useRef<HTMLDivElement | null>(null);
  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const eyebrowLineRef = useRef<HTMLSpanElement | null>(null);
  const headlineLine1Ref = useRef<HTMLSpanElement | null>(null);
  const headlineLine2Ref = useRef<HTMLSpanElement | null>(null);
  const roleLineRef = useRef<HTMLParagraphElement | null>(null);
  const bioRef = useRef<HTMLParagraphElement | null>(null);
  const metricItemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const ctaRowRef = useRef<HTMLDivElement | null>(null);
  const architectureRef = useRef<HTMLDivElement | null>(null);
  const liveDemoRef = useRef<HTMLDivElement | null>(null);

  // Raw and exponentially-damped 3D Ferrari anchor state
  const targetAnchorRef = useRef<HighwayAnchorState>({
    carXPct: 38,
    carYPct: 66,
    carNoseXPct: 48,
    carNoseYPct: 64,
    bldgXPct: 64,
    bldgYPct: 34,
    bldgAnchors: [],
  });
  const dampedAnchorRef = useRef({
    carXPct: 38,
    carYPct: 66,
    noseXPct: 48,
    noseYPct: 64,
    lastTs: 0,
  });
  const latestProgressRef = useRef(0);

  const slides = SHOWCASE_SLIDES.length > 0 ? SHOWCASE_SLIDES : PORTFOLIO_PROJECTS;
  const safeSlideIndex = slides.length > 0 ? slideIndex % slides.length : 0;

  useEffect(() => {
    if (!preloaderDone || prefersReducedMotion || isShowcasePaused || slides.length <= 1) {
      return undefined;
    }
    const timerId = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 6400);
    return () => window.clearInterval(timerId);
  }, [preloaderDone, prefersReducedMotion, isShowcasePaused, slides.length]);

  const syncAnchorAndChoreography = useCallback((p: number) => {
    const stage = stageRef.current;
    const now = performance.now();
    const prevTs = dampedAnchorRef.current.lastTs || now - 16;
    const dt = Math.min(Math.max((now - prevTs) / 1000, 0.001), 0.05);
    dampedAnchorRef.current.lastTs = now;

    const raw = targetAnchorRef.current;
    const targetNoseX = raw.carNoseXPct ?? raw.carXPct;
    const targetNoseY = raw.carNoseYPct ?? raw.carYPct;

    dampedAnchorRef.current.carXPct = dampAnchor(
      dampedAnchorRef.current.carXPct,
      raw.carXPct,
      8.5,
      dt,
    );
    dampedAnchorRef.current.carYPct = dampAnchor(
      dampedAnchorRef.current.carYPct,
      raw.carYPct,
      8.5,
      dt,
    );
    dampedAnchorRef.current.noseXPct = dampAnchor(
      dampedAnchorRef.current.noseXPct,
      targetNoseX,
      9.5,
      dt,
    );
    dampedAnchorRef.current.noseYPct = dampAnchor(
      dampedAnchorRef.current.noseYPct,
      targetNoseY,
      9.5,
      dt,
    );

    const w = stage?.clientWidth || window.innerWidth;
    const h = stage?.clientHeight || window.innerHeight;
    const isDesktop = w >= 768;

    const carX = clampSafeZone((dampedAnchorRef.current.carXPct / 100) * w, 32, w - 32);
    const noseX = clampSafeZone((dampedAnchorRef.current.noseXPct / 100) * w, 40, w - 40);
    const noseY = clampSafeZone((dampedAnchorRef.current.noseYPct / 100) * h, 110, h - 48);

    // Subtle damped 3D magnetic drift clamped to a calm safe zone on desktop; static 0 on mobile
    const driftX = isDesktop
      ? clampSafeZone((dampedAnchorRef.current.carXPct - 44) * 0.34, -14, 14)
      : 0;
    const driftY = isDesktop
      ? clampSafeZone((dampedAnchorRef.current.carYPct - 64) * 0.24, -8, 8)
      : 0;

    // 0. Top Ferrari Telemetry Pill & Hairline Tether
    const pill = telemetryPillRef.current;
    const pillExit = 1 - smootherstep(range01(p, 0.78, 0.89));
    const pillAlpha = pillExit * 0.96;
    if (pill) {
      const pillW = pill.offsetWidth || 264;
      const pillTargetX = isDesktop
        ? clampSafeZone(carX - pillW * 0.5, 24, w - pillW - 24)
        : clampSafeZone((w - pillW) * 0.5, 16, w - pillW - 16);
      const pillY = isDesktop ? 72 : 66;
      pill.style.opacity = pillAlpha.toFixed(3);
      pill.style.transform = `translate3d(${pillTargetX.toFixed(1)}px, ${pillY}px, 0px)`;

      // Delicate SVG hairline tether connecting Ferrari SF90 nose to telemetry anchor (desktop only)
      const tetherAlpha = isDesktop ? pillExit * (1 - smootherstep(range01(p, 0.72, 0.84))) * 0.65 : 0;
      const attachX = pillTargetX + pillW * 0.5;
      const attachY = pillY + (pill.offsetHeight || 28);

      if (tetherLineRef.current) {
        tetherLineRef.current.setAttribute('x1', noseX.toFixed(1));
        tetherLineRef.current.setAttribute('y1', noseY.toFixed(1));
        tetherLineRef.current.setAttribute('x2', attachX.toFixed(1));
        tetherLineRef.current.setAttribute('y2', attachY.toFixed(1));
        tetherLineRef.current.style.opacity = tetherAlpha.toFixed(3);
      }
      if (tetherOuterRef.current) {
        tetherOuterRef.current.setAttribute('cx', noseX.toFixed(1));
        tetherOuterRef.current.setAttribute('cy', noseY.toFixed(1));
        tetherOuterRef.current.style.opacity = (tetherAlpha * 0.7).toFixed(3);
      }
      if (tetherDotRef.current) {
        tetherDotRef.current.setAttribute('cx', noseX.toFixed(1));
        tetherDotRef.current.setAttribute('cy', noseY.toFixed(1));
        tetherDotRef.current.style.opacity = Math.min(1, tetherAlpha * 1.35).toFixed(3);
      }
    }

    // Opening scroll cue fades gently once user begins scrubbing
    if (scrollCueRef.current) {
      const cueAlpha = 1 - smootherstep(range01(p, 0.03, 0.12));
      scrollCueRef.current.style.opacity = cueAlpha.toFixed(3);
      scrollCueRef.current.style.transform = `translate3d(0px, ${((1 - cueAlpha) * 12).toFixed(1)}px, 0px)`;
    }

    // Soft localized editorial scrim fades in with eyebrow and clears before the Ferrari turbo dash
    if (leftScrimRef.current) {
      const scrimIn = smootherstep(range01(p, 0.01, 0.10));
      const scrimOut = 1 - smootherstep(range01(p, 0.79, 0.91));
      leftScrimRef.current.style.opacity = (scrimIn * scrimOut).toFixed(3);
    }

    // 1. Eyebrow tag + hairline scaleX draw line (0.01 -> 0.09)
    applyEyebrowReveal(eyebrowRef.current, eyebrowLineRef.current, p, 0.01, 0.09, {
      exitStart: 0.80,
      exitEnd: 0.90,
      driftX: driftX * 0.65,
      driftY: driftY * 0.5,
    });

    // 2. Headline Line 1 & Headline Line 2 (independent upward mask reveal, offset rhythm)
    applyHeadlineMaskReveal(headlineLine1Ref.current, p, 0.05, 0.14, {
      offsetY: 26,
      exitStart: 0.80,
      exitEnd: 0.91,
      driftX,
      driftY: driftY * 0.6,
    });
    applyHeadlineMaskReveal(headlineLine2Ref.current, p, 0.10, 0.19, {
      offsetY: 30,
      exitStart: 0.80,
      exitEnd: 0.91,
      driftX: driftX * 0.92,
      driftY: driftY * 0.6,
    });

    // Role subtitle line (0.14 -> 0.22)
    applyStaggerReveal(roleLineRef.current, p, 0.14, 0.22, {
      offsetY: 16,
      exitStart: 0.80,
      exitEnd: 0.91,
      driftX: driftX * 0.75,
      driftY: driftY * 0.5,
    });

    // 3. Full unclamped Bio paragraph (0.17 -> 0.26)
    applyStaggerReveal(bioRef.current, p, 0.17, 0.26, {
      offsetY: 18,
      exitStart: 0.80,
      exitEnd: 0.91,
      driftX: driftX * 0.65,
      driftY: driftY * 0.45,
    });

    // 4. 4 Product-Focused Hero Metrics ONE BY ONE (0.05 progress stagger)
    const metricStarts = [0.22, 0.27, 0.32, 0.37];
    metricStarts.forEach((start, idx) => {
      applyStaggerReveal(metricItemRefs.current[idx] ?? null, p, start, start + 0.07, {
        offsetY: 18,
        exitStart: 0.80,
        exitEnd: 0.92,
        driftX: driftX * 0.45,
        driftY: driftY * 0.35,
      });
    });

    // 4b. Action CTA Row (0.42 -> 0.50)
    applyStaggerReveal(ctaRowRef.current, p, 0.42, 0.50, {
      offsetY: 14,
      exitStart: 0.80,
      exitEnd: 0.92,
      driftX: driftX * 0.45,
      driftY: driftY * 0.35,
      interactive: true,
    });

    // 5. Asymmetric Right Column: End-to-End Architecture Blueprint & Live Demo Spotlight
    applyStaggerReveal(architectureRef.current, p, 0.50, 0.60, {
      offsetX: 16,
      offsetY: 14,
      exitStart: 0.80,
      exitEnd: 0.93,
      driftX: -driftX * 0.45,
      driftY: driftY * 0.35,
      interactive: true,
    });
    applyStaggerReveal(liveDemoRef.current, p, 0.58, 0.68, {
      offsetX: 16,
      offsetY: 18,
      exitStart: 0.80,
      exitEnd: 0.94,
      driftX: -driftX * 0.45,
      driftY: driftY * 0.35,
      interactive: true,
    });
  }, []);

  const createScene = useCallback(
    (ctx: PinnedStageContext) =>
      createBugattiHighwayScene(ctx, (anchor: HighwayAnchorState) => {
        targetAnchorRef.current = anchor;
        syncAnchorAndChoreography(latestProgressRef.current);
      }),
    [syncAnchorAndChoreography],
  );

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    return mountPinnedStage({
      canvas,
      section,
      shadows: true,
      smoothing: 10,
      create: createScene,
      onProgress: (p) => {
        latestProgressRef.current = p;
        syncAnchorAndChoreography(p);
      },
    });
  }, [prefersReducedMotion, createScene, syncAnchorAndChoreography]);

  const topFourMetrics = useMemo(() => HERO_METRICS.slice(0, 4), []);
  const fullName = pick(PROFILE.name);
  const headlineLine1 = lang === 'vi' ? 'NGUYỄN DUY' : 'NGUYEN DUY';
  const headlineLine2 = lang === 'vi' ? 'KHƯƠNG' : 'KHUONG';

  const initialHiddenStyle = prefersReducedMotion
    ? undefined
    : ({ opacity: 0, pointerEvents: 'none' as const });

  const editorialStageContent = (
    <div className="relative z-20 mx-auto flex h-full w-full max-w-6xl items-center px-4 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
        {/* LEFT COLUMN (7 cols): Asymmetric Editorial Typography, Bio, 4 Metrics & CTAs */}
        <div className="relative lg:col-span-7">
          {/* Localized Architectural Parchment Scrim for WCAG AAA Legibility */}
          <div
            ref={leftScrimRef}
            aria-hidden="true"
            style={prefersReducedMotion ? undefined : { opacity: 0 }}
            className="pointer-events-none absolute -inset-x-4 -inset-y-4 -z-10 rounded-[8px] sm:-inset-x-6 sm:-inset-y-5"
          >
            <div
              className="h-full w-full rounded-[8px] border border-[#111113]/12 backdrop-blur-[8px]"
              style={{
                background:
                  'linear-gradient(125deg, rgba(247, 246, 242, 0.96) 0%, rgba(247, 246, 242, 0.90) 68%, rgba(247, 246, 242, 0.72) 100%)',
                borderLeft: '2px solid #0F766E',
                boxShadow:
                  '0 18px 42px -24px rgba(17, 17, 19, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.75)',
              }}
            />
          </div>

          {/* 1. Eyebrow + Hairline Draw Rule */}
          <div className="flex items-center gap-3">
            <div
              ref={eyebrowRef}
              style={prefersReducedMotion ? undefined : { opacity: 0 }}
              className="inline-flex items-center gap-2.5 will-change-[transform,opacity]"
            >
              <img
                src={avatarSrc}
                alt={fullName}
                width={24}
                height={24}
                decoding="async"
                onError={() => {
                  if (avatarSrc !== AVATAR_GITHUB_FALLBACK) {
                    setAvatarSrc(AVATAR_GITHUB_FALLBACK);
                  }
                }}
                className="size-6 rounded-[4px] border border-[#111113]/20 object-cover"
              />
              <span className="editorial-eyebrow text-[11px] font-bold text-[#0F5E57]">
                {t.hero.eyebrow}
              </span>
            </div>
            <span
              ref={eyebrowLineRef}
              aria-hidden="true"
              style={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, transform: 'scaleX(0)', transformOrigin: '0% 50%' }
              }
              className="h-px flex-1 bg-[#111113]/22 will-change-[transform,opacity]"
            />
          </div>

          {/* 2. Independent 2-Line Display Headline (Clip-Path Mask + Upward Reveal) */}
          <h1 className="editorial-display mt-3 text-[2rem] font-extrabold tracking-[-0.035em] text-[#111113] sm:text-5xl lg:text-[3.45rem]">
            <span
              ref={headlineLine1Ref}
              style={prefersReducedMotion ? undefined : { opacity: 0 }}
              className="block will-change-[transform,opacity,clip-path]"
            >
              {headlineLine1}
            </span>
            <span
              ref={headlineLine2Ref}
              style={prefersReducedMotion ? undefined : { opacity: 0 }}
              className="mt-0.5 block text-[#0F766E] will-change-[transform,opacity,clip-path]"
            >
              {headlineLine2}
            </span>
          </h1>

          {/* Role & Location Line */}
          <p
            ref={roleLineRef}
            style={prefersReducedMotion ? undefined : { opacity: 0 }}
            className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-semibold tracking-[0.11em] text-[#2F333A] uppercase will-change-[transform,opacity]"
          >
            <span className="text-[#111113]">@{PROFILE.handle}</span>
            <span aria-hidden="true" className="text-[#0F766E]">/</span>
            <span>{pick(PROFILE.roleTitles.all)}</span>
            <span aria-hidden="true" className="text-[#0F766E]">/</span>
            <span className="text-[#0F5E57]">{t.hero.liveStatus}</span>
          </p>

          {/* 3. Full Bio Paragraph — Unclamped so full copy reads cleanly on Desktop & Mobile */}
          <p
            ref={bioRef}
            style={prefersReducedMotion ? undefined : { opacity: 0 }}
            className="editorial-body mt-3 text-xs font-medium leading-[1.6] text-[#1F242C] will-change-[transform,opacity] sm:text-[0.94rem]"
          >
            {pick(PROFILE.summaries.all)}
          </p>

          {/* 4. 4 Product-Focused Metrics — Indexed Hairline Editorial Strip (Sequential 1-by-1 Reveal) */}
          <ul
            role="list"
            aria-label={t.hero.telemetryTitle}
            className="mt-4 grid grid-cols-2 border-y border-[#111113]/18 sm:grid-cols-4"
          >
            {topFourMetrics.map((metric, idx) => (
              <li
                key={metric.id}
                ref={(el) => {
                  metricItemRefs.current[idx] = el;
                }}
                style={prefersReducedMotion ? undefined : { opacity: 0 }}
                className={`flex flex-col justify-between px-2.5 py-2.5 will-change-[transform,opacity] ${
                  idx % 2 === 1 ? 'border-l border-[#111113]/14' : ''
                } ${idx >= 2 ? 'border-t border-[#111113]/14 sm:border-t-0 sm:border-l' : ''}`}
              >
                <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#525866] tabular-nums">
                  0{idx + 1}
                </span>
                <span className="font-display mt-0.5 block text-xl font-extrabold tracking-tight tabular-nums text-[#111113] sm:text-2xl">
                  <AnimatedMetricValue
                    id={metric.id}
                    value={metric.value}
                    preloaderDone={preloaderDone}
                    reducedMotion={prefersReducedMotion}
                  />
                </span>
                <span className="mt-0.5 block font-mono text-[10px] font-semibold tracking-[0.05em] text-[#2F333A]">
                  {pick(metric.label)}
                </span>
              </li>
            ))}
          </ul>

          {/* 4b. Architectural Action Row */}
          <div
            ref={ctaRowRef}
            style={initialHiddenStyle}
            className="mt-4 flex flex-wrap items-center gap-2 will-change-[transform,opacity]"
          >
            <a
              href="#projects"
              className="group/cta inline-flex min-h-9 items-center gap-2 rounded-[4px] border border-[#111113] bg-[#111113] px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-[#F7F6F2] uppercase transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E]"
            >
              <span>{t.hero.exploreProjects}</span>
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:translate-x-1 motion-reduce:transition-none"
              />
            </a>
            <a
              href="#demos"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-[#0F766E]/40 bg-white/95 px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-[#0A4F4A] uppercase transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-[#F7F6F2]"
            >
              <Play className="size-3 shrink-0" aria-hidden="true" />
              <span>{t.nav.demos}</span>
            </a>
            <a
              href="#contact"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-[#111113]/25 bg-white/95 px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-[#111113] uppercase transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-white hover:text-[#0A4F4A]"
            >
              <span>{t.hero.contactCta}</span>
            </a>
            <a
              href={PROFILE.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`TikTok ${PROFILE.tiktokHandle}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-[#111113]/22 bg-white/95 px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#111113] transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-white hover:text-[#0A4F4A]"
            >
              <TikTokGlyph className="size-3.5 shrink-0 text-[#0F766E]" />
              <span>{PROFILE.tiktokHandle}</span>
            </a>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Editorial Asymmetric Offset — Product Architecture + Live Demo Spotlight */}
        <div className="flex flex-col gap-3.5 lg:col-span-5 lg:pt-6">
          {/* End-to-End Product Architecture Blueprint (Desktop) */}
          <div
            ref={architectureRef}
            style={initialHiddenStyle}
            className="hidden min-w-0 will-change-[transform,opacity] lg:block"
          >
            <HeroCommandDeckArt compact />
          </div>

          {/* Live Demo Spotlight Card */}
          {slides.length > 0 ? (
            <div
              ref={liveDemoRef}
              style={initialHiddenStyle}
              className="min-w-0 will-change-[transform,opacity]"
            >
              <SpotlightTiltCard
                maxTilt={1.6}
                className="arch-surface-light relative flex flex-col justify-between p-3 text-[#111113]"
              >
                <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#111113]/12 pb-1.5 font-mono text-[10.5px]">
                  <span className="font-bold tracking-[0.14em] text-[#0F5E57] uppercase">
                    {t.hero.featuredShowcaseLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-[#525866]">
                      0{safeSlideIndex + 1} / 0{slides.length}
                    </span>
                    {!prefersReducedMotion && slides.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setIsShowcasePaused((prev) => !prev)}
                        aria-label={
                          isShowcasePaused
                            ? lang === 'vi'
                              ? 'Tiếp tục trình chiếu demo'
                              : 'Resume demo showcase'
                            : lang === 'vi'
                              ? 'Tạm dừng trình chiếu demo'
                              : 'Pause demo showcase'
                        }
                        className="inline-flex min-h-6 cursor-pointer items-center gap-1 rounded-[4px] border border-[#111113]/20 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2F333A] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:text-[#0F5E57]"
                      >
                        {isShowcasePaused ? (
                          <>
                            <Play className="size-2.5 shrink-0" aria-hidden="true" />
                            <span>{lang === 'vi' ? 'Chạy' : 'Play'}</span>
                          </>
                        ) : (
                          <>
                            <Pause className="size-2.5 shrink-0" aria-hidden="true" />
                            <span>{lang === 'vi' ? 'Dừng' : 'Pause'}</span>
                          </>
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="relative aspect-[16/8.6] w-full overflow-hidden rounded border border-[#111113]/14 bg-[#111113]">
                  {slides.map((slide, idx) => {
                    const isActive = idx === safeSlideIndex;
                    return (
                      <motion.div
                        key={slide.id}
                        initial={false}
                        animate={{
                          opacity: isActive ? 1 : 0,
                          scale: isActive ? 1 : 1.02,
                        }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.55,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        aria-hidden={!isActive}
                        className={`absolute inset-0 h-full w-full ${
                          isActive ? 'z-10' : 'pointer-events-none z-0'
                        }`}
                      >
                        <img
                          src={slide.previewImage}
                          alt={pick(slide.previewAlt)}
                          width={1280}
                          height={720}
                          loading="eager"
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                          decoding="async"
                          className="h-full w-full object-cover object-top"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111113]/90 via-[#111113]/20 to-transparent"
                        />
                        <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-3">
                          <div className="min-w-0 text-[#F7F6F2]">
                            <p className="truncate text-xs font-bold sm:text-sm">
                              {pick(slide.title)}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#CBD5E1]">
                              {slide.techStack.slice(0, 3).join(' · ')}
                            </p>
                          </div>
                          {slide.liveDemoUrl ? (
                            <a
                              href={slide.liveDemoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              tabIndex={isActive ? undefined : -1}
                              aria-label={`${t.arsenal.openLiveDemo}: ${pick(slide.title)}`}
                              className="group inline-flex min-h-7 shrink-0 items-center gap-1 rounded border border-white/80 bg-[#F7F6F2] px-2.5 py-1 font-mono text-[10px] font-bold text-[#111113] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
                            >
                              <span>{t.arsenal.liveDemo}</span>
                              <ExternalLink
                                aria-hidden="true"
                                className="size-2.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                              />
                            </a>
                          ) : null}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </SpotlightTiltCard>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (prefersReducedMotion) {
    return (
      <section
        id="prologue"
        aria-label={fullName}
        style={{ backgroundColor: HIGHWAY_END_BG }}
        className="relative flex h-dvh w-full items-center overflow-y-auto pt-16 pb-6"
      >
        {editorialStageContent}
      </section>
    );
  }

  return (
    <section
      id="prologue"
      ref={sectionRef}
      aria-label={fullName}
      style={{ backgroundColor: HIGHWAY_END_BG }}
      className="relative z-10 h-[280dvh] w-full scroll-mt-16"
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-dvh w-full items-center overflow-hidden pt-16 pb-4"
      >
        {/* Live 3D Ferrari SF90 Coastal Highway & Skyline Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />

        {/* Delicate 3D Ferrari Nose Hairline Tether SVG (Desktop only) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-15 hidden h-full w-full md:block"
        >
          <line
            ref={tetherLineRef}
            stroke="#0F766E"
            strokeWidth="1"
            strokeDasharray="3 4"
            style={{ opacity: 0 }}
          />
          <circle
            ref={tetherOuterRef}
            r="7"
            fill="none"
            stroke="#0F766E"
            strokeWidth="1"
            style={{ opacity: 0 }}
          />
          <circle
            ref={tetherDotRef}
            r="2.8"
            fill="#0F766E"
            stroke="#F7F6F2"
            strokeWidth="1.2"
            style={{ opacity: 0 }}
          />
        </svg>

        {/* 3D-Anchored Top Editorial Telemetry Pill */}
        <div
          ref={telemetryPillRef}
          aria-hidden="true"
          style={{ opacity: 0.94, transform: 'translate3d(24px, 72px, 0px)' }}
          className="pointer-events-none absolute left-0 top-0 z-20 inline-flex items-center gap-2 rounded-[4px] border border-white/16 bg-[#111113]/88 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.15em] text-[#F7F6F2] uppercase backdrop-blur-md will-change-[transform,opacity]"
        >
          <span className="relative flex size-2 shrink-0 items-center justify-center">
            <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#2DD4BF]/60" />
            <span className="relative size-1.5 rounded-full bg-[#2DD4BF]" />
          </span>
          <span>{t.hero.eyebrow}</span>
        </div>

        {/* Initial Scroll Cue (visible at p = 0 over Ferrari, fades smoothly once scrolling starts) */}
        <div
          ref={scrollCueRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center will-change-[transform,opacity]"
        >
          <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#111113]/18 bg-[#F7F6F2]/94 px-3.5 py-1.5 font-mono text-[10.5px] font-semibold tracking-[0.16em] text-[#111113] uppercase shadow-xs backdrop-blur-md">
            <span>{t.hero.scrollCue}</span>
            <span aria-hidden="true" className="text-[#0F766E]">
              ↓
            </span>
          </div>
        </div>

        {/* Soft bottom contrast gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16"
          style={{
            background:
              'linear-gradient(0deg, rgba(17,17,19,0.22) 0%, transparent 100%)',
          }}
        />

        {editorialStageContent}
      </div>
    </section>
  );
}

export default HeroSection;
