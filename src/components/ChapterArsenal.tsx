import {
  ArrowUpRight,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  Network,
  Radio,
} from 'lucide-react';
import {
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import { CAPSTONE_PROJECT, PORTFOLIO_PROJECTS } from '../data/githubProjects';
import { useGitHubRepos } from '../hooks/useGitHubRepos';
import {
  AIRLINER_CRUISE_BOTTOM_BG,
  AIRLINER_CRUISE_TOP_BG,
  type AirlinerCruiseAnchor,
  createAirlinerCruiseScene,
} from '../three/airlinerCruiseScene';
import { mountPinnedStage, range01, smootherstep } from '../three/pinnedStage';
import {
  applyEyebrowReveal,
  applyHeadlineMaskReveal,
  applyStaggerReveal,
  clampSafeZone,
  dampAnchor,
} from '../three/textChoreography';
import type { LiveGitHubRepo, PortfolioProject } from '../types/portfolio';
import { ProjectCard } from './ProjectCard';
import { ProjectDetailModal } from './ProjectDetailModal';

export interface ChapterArsenalProps {
  onHoverProject?: (index: number | null) => void;
}

const TOTAL_PROJECTS = PORTFOLIO_PROJECTS.length;
const MAX_INDEX = TOTAL_PROJECTS - 1;

// Scroll progress window allocated for scrubbing across the 4 project cards [0..3] (only after ship zoom settles at 0.50),
// finishing at 0.86 to hold a clean Settled Dwell [0.86..0.91] before transitioning out [0.91..0.96]
const PROJECT_PROGRESS_START = 0.6;
const PROJECT_PROGRESS_SPAN = 0.26;

/**
- Maps normalized slide progress [0.54..0.94] to continuous card index [0..3]
- with a subtle cosine dwell around each card center (exact at integers 0, 1, 2, 3).
 */
function mapProgressToArcIndex(p: number): number {
  const clamped = Math.max(
    0,
    Math.min(1, (p - PROJECT_PROGRESS_START) / PROJECT_PROGRESS_SPAN),
  );
  const raw = clamped * MAX_INDEX;
  return raw - Math.sin(raw * Math.PI * 2) * 0.06;
}

function getProgressForProject(index: number): number {
  const clampedIdx = Math.max(0, Math.min(MAX_INDEX, index));
  return PROJECT_PROGRESS_START + (clampedIdx / MAX_INDEX) * PROJECT_PROGRESS_SPAN;
}

interface ArcProjectSlideProps {
  project: PortfolioProject;
  index: number;
  arcIndex: MotionValue<number>;
  repoMap: Record<string, LiveGitHubRepo>;
  isActive: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
  onOpenDetail: (project: PortfolioProject) => void;
  onHoverChange?: (index: number | null) => void;
}

function ArcProjectSlide({
  project,
  index,
  arcIndex,
  repoMap,
  isActive,
  reducedMotion,
  onSelect,
  onOpenDetail,
  onHoverChange,
}: ArcProjectSlideProps) {
  const transform = useTransform(arcIndex, (pos) => {
    const delta = index - pos;
    if (reducedMotion) {
      return `translate3d(${(delta * 470).toFixed(1)}px, 0px, 0px)`;
    }

    const clampedDelta = Math.max(-2.6, Math.min(2.6, delta));
    const theta = clampedDelta * 0.52;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const x = sinT * 1080;
    const y = (1 - cosT) * 54;
    const z = (cosT - 1) * 320;
    const rotateY = -theta * (180 / Math.PI) * 0.72;
    const rotateZ = sinT * 1.8;
    const scale = Math.max(0.8, 1 - Math.abs(clampedDelta) * 0.12);

    return `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
  });

  const opacity = useTransform(arcIndex, (pos) => {
    const dist = Math.abs(index - pos);
    if (dist >= 1.9) return 0;
    return Math.max(0, 1 - dist * 0.5);
  });

  const zIndex = useTransform(arcIndex, (pos) => {
    const dist = Math.abs(index - pos);
    return 40 - Math.round(dist * 10);
  });

  return (
    <motion.div
      style={{
        transform,
        opacity,
        zIndex,
        transformStyle: 'preserve-3d',
      }}
      onClick={(e) => {
        if (!isActive) {
          e.preventDefault();
          onSelect(index);
        }
      }}
      onMouseEnter={() => onHoverChange?.(index)}
      onMouseLeave={() => onHoverChange?.(null)}
      onFocus={() => onHoverChange?.(index)}
      onBlur={() => onHoverChange?.(null)}
      className={`absolute top-1/2 left-1/2 -mt-[270px] -ml-[228px] h-[540px] w-[456px] will-change-transform lg:-ml-[242px] lg:w-[484px] ${isActive ? 'cursor-default' : 'cursor-pointer'
        }`}
    >
      <div
        className={`h-full ${isActive ? 'pointer-events-auto' : 'pointer-events-none select-none'}`}
      >
        <ProjectCard
          project={project}
          repoMap={repoMap}
          highlighted={isActive}
          index={index}
          onOpenDetail={onOpenDetail}
          disableEntryMotion
        />
      </div>
    </motion.div>
  );
}

export function ChapterArsenal({ onHoverProject }: ChapterArsenalProps = {}) {
  const { lang, t, pick } = usePreferences();
  const { profile, repos, repoMap, status } = useGitHubRepos();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sequential choreography refs (zero React re-renders during scroll)
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const sloganRef = useRef<HTMLDivElement | null>(null);
  const headerBoxRef = useRef<HTMLDivElement | null>(null);
  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const eyebrowLineRef = useRef<HTMLSpanElement | null>(null);
  const headlineLine1Ref = useRef<HTMLSpanElement | null>(null);
  const headlineLine2Ref = useRef<HTMLSpanElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const controlsBarRef = useRef<HTMLDivElement | null>(null);
  const carouselStageRef = useRef<HTMLDivElement | null>(null);
  const mobileCardRef = useRef<HTMLDivElement | null>(null);
  const capstoneRef = useRef<HTMLDivElement | null>(null);

  // 3D Cruise Ship Anchor + SVG Hairline Tether refs
  const anchorTargetRef = useRef<AirlinerCruiseAnchor>({
    shipXPct: 50,
    shipYPct: 56,
    orbitT: 0,
  });
  const dampedAnchorRef = useRef({ xPct: 50, yPct: 56 });
  const lastFrameTimeRef = useRef(0);
  const tetherSvgRef = useRef<SVGSVGElement | null>(null);
  const tetherLineRef = useRef<SVGLineElement | null>(null);
  const tetherOriginDotRef = useRef<SVGCircleElement | null>(null);
  const tetherShipRingRef = useRef<SVGCircleElement | null>(null);
  const tetherShipDotRef = useRef<SVGCircleElement | null>(null);

  const arcIndex = useMotionValue(0);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  // Optimistic click lock so rapid <, >, 01-04 clicks never desync against damped scroll progress
  const pendingTargetIndexRef = useRef<number | null>(null);
  const pendingTargetUntilRef = useRef(0);

  useMotionValueEvent(arcIndex, 'change', (latest) => {
    const rounded = Math.max(0, Math.min(MAX_INDEX, Math.round(latest)));
    const pendingIdx = pendingTargetIndexRef.current;
    if (pendingIdx !== null) {
      const now = performance.now();
      if (rounded === pendingIdx || now >= pendingTargetUntilRef.current) {
        pendingTargetIndexRef.current = null;
      } else {
        return;
      }
    }
    setActiveProjectIndex((prev) => (prev === rounded ? prev : rounded));
  });

  // Cancel optimistic click lock immediately when user manually wheels/touches
  useEffect(() => {
    const clearPending = () => {
      pendingTargetIndexRef.current = null;
    };
    window.addEventListener('wheel', clearPending, { passive: true });
    window.addEventListener('touchmove', clearPending, { passive: true });
    return () => {
      window.removeEventListener('wheel', clearPending);
      window.removeEventListener('touchmove', clearPending);
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    lastFrameTimeRef.current = performance.now();

    return mountPinnedStage({
      canvas,
      section,
      shadows: false,
      smoothing: 10,
      create: (ctx) =>
        createAirlinerCruiseScene(ctx, (anchor) => {
          anchorTargetRef.current = anchor;
        }),
      onProgress: (p) => {
        const now = performance.now();
        const dt = Math.min((now - lastFrameTimeRef.current) / 1000, 0.05);
        lastFrameTimeRef.current = now;

        const isDesktop = window.innerWidth >= 768;
        const rawTarget = anchorTargetRef.current;
        const clampedTargetX = clampSafeZone(rawTarget.shipXPct, 18, 82);
        const clampedTargetY = clampSafeZone(rawTarget.shipYPct, 24, 78);

        dampedAnchorRef.current.xPct = dampAnchor(
          dampedAnchorRef.current.xPct,
          clampedTargetX,
          7.5,
          dt,
        );
        dampedAnchorRef.current.yPct = dampAnchor(
          dampedAnchorRef.current.yPct,
          clampedTargetY,
          7.5,
          dt,
        );

        const driftX = isDesktop
          ? clampSafeZone((dampedAnchorRef.current.xPct - 50) * 0.24, -12, 12)
          : 0;
        const driftY = isDesktop
          ? clampSafeZone((dampedAnchorRef.current.yPct - 54) * 0.16, -7, 7)
          : 0;

        // 0a. Opening Slogan & SD-WAN Capstone appear while the airliner sweeps across the cloud sea (0.05 -> 0.42)
        if (sloganRef.current) {
          const sloganEnter = smootherstep(range01(p, 0.05, 0.18));
          const sloganExit = 1 - smootherstep(range01(p, 0.32, 0.42));
          const sloganOp = sloganEnter * sloganExit;
          const sloganY = (1 - sloganEnter) * 18 - (1 - sloganExit) * 14;
          const sloganScale = 0.96 + sloganEnter * 0.04;
          sloganRef.current.style.opacity = sloganOp.toFixed(3);
          sloganRef.current.style.transform = `translate3d(0, ${sloganY.toFixed(1)}px, 0) scale(${sloganScale.toFixed(4)})`;
        }
        if (capstoneRef.current) {
          const capEnter = smootherstep(range01(p, 0.08, 0.2));
          const capExit = 1 - smootherstep(range01(p, 0.32, 0.42));
          const capOp = capEnter * capExit;
          const capY = (1 - capEnter) * 20 + (1 - capExit) * 14;
          capstoneRef.current.style.opacity = capOp.toFixed(3);
          capstoneRef.current.style.transform = `translate3d(0, ${capY.toFixed(1)}px, 0)`;
          capstoneRef.current.style.pointerEvents = capOp > 0.5 ? 'auto' : 'none';
        }

        // 0b. Keep airliner flyover & camera dive unobstructed; fade scrim & header in as camera settles (0.46 -> 0.61), exit cleanly (0.91 -> 0.96)
        if (scrimRef.current) {
          const scrimIn = smootherstep(range01(p, 0.46, 0.56));
          const scrimOut = 1 - smootherstep(range01(p, 0.91, 0.96));
          scrimRef.current.style.opacity = (scrimIn * scrimOut).toFixed(3);
        }
        applyStaggerReveal(headerBoxRef.current, p, 0.48, 0.56, {
          offsetY: 16,
          exitStart: 0.91,
          exitEnd: 0.96,
          driftX: driftX * 0.4,
          driftY: driftY * 0.35,
        });

        // 1. Sequential Editorial Header Reveals — ONLY AFTER camera zooms down onto cruise ship (100% by 0.61)
        applyEyebrowReveal(eyebrowRef.current, eyebrowLineRef.current, p, 0.5, 0.57, {
          exitStart: 0.91,
          exitEnd: 0.96,
          driftX: driftX * 0.5,
          driftY: driftY * 0.4,
        });
        applyHeadlineMaskReveal(headlineLine1Ref.current, p, 0.52, 0.59, {
          offsetY: 20,
          exitStart: 0.91,
          exitEnd: 0.96,
          driftX: driftX * 0.65,
          driftY: driftY * 0.45,
        });
        applyHeadlineMaskReveal(headlineLine2Ref.current, p, 0.54, 0.6, {
          offsetY: 18,
          exitStart: 0.91,
          exitEnd: 0.96,
          driftX: driftX * 0.75,
          driftY: driftY * 0.45,
        });
        applyStaggerReveal(subtitleRef.current, p, 0.55, 0.61, {
          offsetY: 14,
          exitStart: 0.91,
          exitEnd: 0.96,
          driftX: driftX * 0.5,
          driftY: driftY * 0.35,
        });
        applyStaggerReveal(controlsBarRef.current, p, 0.54, 0.6, {
          offsetY: 14,
          exitStart: 0.91,
          exitEnd: 0.96,
          interactive: true,
        });

        // 2. Project Showcase Stage — reveals cleanly at 0.54 -> 0.61, holds through Dwell, vacates at 0.91 -> 0.96
        applyStaggerReveal(carouselStageRef.current, p, 0.54, 0.61, {
          offsetY: 26,
          exitStart: 0.91,
          exitEnd: 0.96,
          interactive: true,
        });
        applyStaggerReveal(mobileCardRef.current, p, 0.54, 0.61, {
          offsetY: 20,
          exitStart: 0.91,
          exitEnd: 0.96,
          interactive: true,
        });

        // 4. Desktop SVG Hairline Tether tracking the 3D Cruise Ship projection
        if (tetherSvgRef.current) {
          const tetherIn = Math.max(0, Math.min(1, (p - 0.52) / 0.12));
          const tetherOut = 1 - smootherstep(range01(p, 0.9, 0.95));
          const tetherAlpha = isDesktop ? tetherIn * tetherOut * 0.55 : 0;
          tetherSvgRef.current.style.opacity = tetherAlpha.toFixed(3);
          if (tetherAlpha > 0.01) {
            const originX = 16;
            const originY = 18;
            const shipX = dampedAnchorRef.current.xPct;
            const shipY = dampedAnchorRef.current.yPct;

            tetherLineRef.current?.setAttribute('x1', `${originX.toFixed(2)}%`);
            tetherLineRef.current?.setAttribute('y1', `${originY.toFixed(2)}%`);
            tetherLineRef.current?.setAttribute('x2', `${shipX.toFixed(2)}%`);
            tetherLineRef.current?.setAttribute('y2', `${shipY.toFixed(2)}%`);

            tetherOriginDotRef.current?.setAttribute('cx', `${originX.toFixed(2)}%`);
            tetherOriginDotRef.current?.setAttribute('cy', `${originY.toFixed(2)}%`);

            tetherShipRingRef.current?.setAttribute('cx', `${shipX.toFixed(2)}%`);
            tetherShipRingRef.current?.setAttribute('cy', `${shipY.toFixed(2)}%`);

            tetherShipDotRef.current?.setAttribute('cx', `${shipX.toFixed(2)}%`);
            tetherShipDotRef.current?.setAttribute('cy', `${shipY.toFixed(2)}%`);
          }
        }

        // 5. Continuous Project Arc Index synchronized with cruise ship orbit
        arcIndex.set(mapProgressToArcIndex(p));
      },
    });
  }, [prefersReducedMotion, arcIndex]);

  const scrollToProject = useCallback(
    (index: number) => {
      const clampedIdx = Math.max(0, Math.min(MAX_INDEX, index));
      pendingTargetIndexRef.current = clampedIdx;
      pendingTargetUntilRef.current = performance.now() + 950;
      setActiveProjectIndex(clampedIdx);

      if (prefersReducedMotion) {
        arcIndex.set(clampedIdx);
        return;
      }

      const targetP = getProgressForProject(clampedIdx);
      const section = sectionRef.current;
      if (section?.closest('[data-slide-progress]')) {
        window.dispatchEvent(
          new CustomEvent('portfolio:set-slide-progress', {
            detail: { progress: targetP },
          }),
        );
        return;
      }

      if (section) {
        const rect = section.getBoundingClientRect();
        const sectionTop = rect.top + window.scrollY;
        const totalScrollable = Math.max(1, section.offsetHeight - window.innerHeight);
        const targetTop = Math.max(0, sectionTop + targetP * totalScrollable);
        window.dispatchEvent(
          new CustomEvent('portfolio:scroll-to', { detail: { top: targetTop } }),
        );
      }
    },
    [prefersReducedMotion, arcIndex],
  );

  const handleOpenDetail = useCallback((project: PortfolioProject) => {
    setSelectedProject(project);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedProject(null);
  }, []);

  const activeProject = PORTFOLIO_PROJECTS[activeProjectIndex] ?? PORTFOLIO_PROJECTS[0];
  const headlineLine2Text =
    lang === 'vi' ? 'Kiến Trúc & Demo Trực Tuyến' : 'Architecture & Live Builds';

  const selectorControls = (
    <div
      role="group"
      aria-label={t.arsenal.projectPageAria}
      className="flex items-center gap-1 font-mono text-xs font-bold"
    >
      <span className="mr-1 inline-flex h-8 items-center rounded-[4px] border border-[#111113] bg-[#111113] px-2 text-[11px] font-bold text-[#F7F6F2] tabular-nums">
        0{activeProjectIndex + 1} / 0{TOTAL_PROJECTS}
      </span>

      <button
        type="button"
        onClick={() => scrollToProject(activeProjectIndex - 1)}
        disabled={activeProjectIndex === 0}
        aria-label={t.arsenal.prevProjectAria}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[4px] border border-[#111113]/20 bg-white text-[#111113] transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="size-3.5" aria-hidden="true" />
      </button>

      {PORTFOLIO_PROJECTS.map((proj, i) => {
        const num = i + 1;
        const isActive = activeProjectIndex === i;
        return (
          <button
            key={proj.id}
            type="button"
            onClick={() => scrollToProject(i)}
            aria-label={`${t.arsenal.projectPageAria} 0${num}`}
            aria-pressed={isActive}
            className={`inline-flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-[4px] border px-2 text-[10.5px] font-bold tabular-nums transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${isActive
              ? 'border-[#0F766E] bg-[#0F766E] text-white'
              : 'border-[#111113]/20 bg-white text-[#111113] hover:border-[#0F766E] hover:text-[#0F5E57]'
              }`}
          >
            0{num}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => scrollToProject(activeProjectIndex + 1)}
        disabled={activeProjectIndex === MAX_INDEX}
        aria-label={t.arsenal.nextProjectAria}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[4px] border border-[#111113]/20 bg-white text-[#111113] transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );

  const githubBadges = (
    <div className="hidden flex-wrap items-center gap-1.5 font-mono text-[10.5px] lg:flex">
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#111113]/16 bg-white/95 px-2.5 py-1 font-semibold text-[#1E293B]">
        {status === 'live' ? (
          <Radio className="size-3 text-[#0F766E]" aria-hidden="true" />
        ) : (
          <Database className="size-3 text-[#B45309]" aria-hidden="true" />
        )}
        <span>{status === 'live' ? t.arsenal.syncLive : t.arsenal.syncSnapshot}</span>
      </span>

      <a
        href={profile.html_url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#111113]/20 bg-white px-2.5 py-1 font-bold text-[#111113] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:text-[#0F5E57]"
      >
        <BookMarked className="size-3 text-[#0F766E]" aria-hidden="true" />
        <span>
          @{profile.login} ({repos.length})
        </span>
        <ExternalLink className="size-2.5" aria-hidden="true" />
      </a>
    </div>
  );

  const capstoneCard = (
    <div className="arch-surface-dark pointer-events-auto mx-auto flex w-full max-w-2xl flex-col justify-between gap-4 p-5 text-[#F7F6F2]">
      {/* Phần trên: Badge + Tiêu đề + Tech stack xếp dọc */}
      <div className="flex flex-col items-start gap-3">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border border-[#2DD4BF]/35 bg-[#0F766E]/25 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#5EEAD4] uppercase">
          <Network className="size-3 shrink-0" aria-hidden="true" />
          <span>{t.arsenal.capstoneBadge}</span>
        </span>

        <h3 className="font-display text-base leading-snug font-extrabold tracking-[-0.02em] text-[#F7F6F2] sm:text-lg">
          {pick(CAPSTONE_PROJECT.title)}
        </h3>

        <ul
          role="list"
          aria-label={t.arsenal.capstoneLabel}
          className="flex flex-wrap items-center gap-1.5 pt-1"
        >
          {CAPSTONE_PROJECT.techStack.slice(0, 5).map((tech) => (
            <li
              key={tech}
              className="rounded-[4px] border border-white/16 bg-white/[0.06] px-2 py-1 font-mono text-[10.5px] font-medium text-[#E2E8F0]"
            >
              {tech}
            </li>
          ))}
        </ul>
      </div>

      {/* Phần đáy: Nút CTA kéo full ngang cho cân đối với khung dọc */}
      <a
        href={CAPSTONE_PROJECT.reportUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group/cap mt-1 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-[#2DD4BF]/40 bg-[#0F766E] px-4 py-2 font-mono text-[11px] font-bold tracking-[0.06em] text-white uppercase transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#5EEAD4] hover:bg-[#115E59]"
      >
        <span>{t.arsenal.viewReport}</span>
        <ArrowUpRight
          className="size-3.5 shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cap:translate-x-0.5 group-hover/cap:-translate-y-0.5 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </a>
    </div>
  );

  const bottomDock = capstoneCard;

  if (prefersReducedMotion) {
    return (
      <section
        id="projects"
        ref={sectionRef}
        aria-label={t.arsenal.title}
        data-lenis-prevent=""
        style={{
          background: `linear-gradient(180deg, ${AIRLINER_CRUISE_TOP_BG} 0%, #27394F 22%, ${AIRLINER_CRUISE_BOTTOM_BG} 100%)`,
        }}
        className="relative z-10 h-dvh scroll-mt-16 overflow-y-auto px-4 pt-20 pb-12 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-[10px] border border-[#111113]/16 bg-[#FAF9F5]/95 px-5 py-4 text-[#111113]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="editorial-eyebrow font-bold text-[#0F5E57]">
                  {t.arsenal.chapterEyebrow}
                </span>
                <span aria-hidden="true" className="h-px w-10 bg-[#0F766E]/60" />
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
                {t.arsenal.title} — {headlineLine2Text}
              </h2>
              <p className="editorial-body mt-1 text-sm text-[#334155]">
                {t.arsenal.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {githubBadges}
              {selectorControls}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {PORTFOLIO_PROJECTS.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                repoMap={repoMap}
                index={index}
                highlighted={activeProjectIndex === index}
                onOpenDetail={handleOpenDetail}
                disableEntryMotion
              />
            ))}
          </div>

          {bottomDock}
        </div>

        <ProjectDetailModal
          project={selectedProject}
          repoMap={repoMap}
          onClose={handleCloseDetail}
        />
      </section>
    );
  }

  return (
    <section
      id="projects"
      ref={sectionRef}
      aria-label={t.arsenal.title}
      style={{ backgroundColor: AIRLINER_CRUISE_BOTTOM_BG }}
      className="relative z-10 h-[440dvh] w-full scroll-mt-16"
    >
      <div className="sticky top-0 flex h-dvh w-full flex-col justify-between overflow-hidden pt-14 pb-2.5 sm:pt-16 sm:pb-3">
        {/* Live 3D Airliner -> Cruise Ship & Sunset Ocean Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full will-change-[opacity]"
        />

        {/* Localized Editorial Gradient Scrim for WCAG AA+ Contrast Over 3D Ocean (fades in only after ship zoom) */}
        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 will-change-[opacity]"
          style={{
            opacity: 0,
            background:
              'linear-gradient(180deg, rgba(16,21,40,0.58) 0%, rgba(16,21,40,0.16) 24%, rgba(245,239,226,0.22) 62%, rgba(245,239,226,0.82) 100%)',
          }}
        />

        {/* Top & Bottom Edge Feathering */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12"
          style={{
            background: `linear-gradient(180deg, ${AIRLINER_CRUISE_TOP_BG} 0%, transparent 100%)`,
          }}
        />

        {/* Desktop SVG Hairline Tether anchored to 3D Cruise Ship Bow/Deck Projection */}
        <svg
          ref={tetherSvgRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full md:block"
        >
          <line
            ref={tetherLineRef}
            x1="16%"
            y1="18%"
            x2="50%"
            y2="56%"
            stroke="#FAF9F5"
            strokeWidth="1"
            strokeDasharray="3 4"
            strokeOpacity="0.85"
          />
          <circle
            ref={tetherOriginDotRef}
            cx="16%"
            cy="18%"
            r="2.5"
            fill="#0F766E"
            stroke="#FAF9F5"
            strokeWidth="1"
          />
          <circle
            ref={tetherShipRingRef}
            cx="50%"
            cy="56%"
            r="7"
            fill="none"
            stroke="#FAF9F5"
            strokeWidth="1"
            strokeOpacity="0.85"
          />
          <circle
            ref={tetherShipDotRef}
            cx="50%"
            cy="56%"
            r="2.5"
            fill="#0F766E"
          />
        </svg>

        {/* Opening Slogan: appears at top while the airliner sweeps across the cloud sea (0.06 -> 0.46) */}
        <div
          ref={sloganRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-x-0 top-16 z-20 flex flex-col items-center px-4 text-center will-change-[transform,opacity] sm:top-20"
        >
          <div className="arch-surface-dark w-full max-w-2xl px-6 py-3.5">
            <span className="block font-mono text-[10.5px] font-bold tracking-[0.2em] text-[#5EEAD4] uppercase">
              {lang === 'vi' ? '04 · SẢN PHẨM THỰC TẾ' : '04 · END-TO-END DELIVERY'}
            </span>
            <p className="editorial-display mt-1 text-balance text-2xl font-extrabold tracking-tight text-[#F7F6F2] sm:text-4xl">
              {lang === 'vi' ? 'Đóng Gói Sản Phẩm Trọn Gói' : 'End-to-End Product Delivery'}
            </p>
            <p className="mt-1 font-mono text-[11px] font-medium text-[#D8DEE9] sm:text-xs">
              {lang === 'vi'
                ? 'Từ thiết kế, mã nguồn đến triển khai — 4 hệ thống thực chiến & đồ án mạng doanh nghiệp'
                : 'From architecture & code to cloud production — 4 live platforms & enterprise SD-WAN capstone'}
            </p>
          </div>
        </div>

        {/* SD-WAN Enterprise Network Capstone: appears cleanly below the airliner flyby (0.10 -> 0.46) */}
        <div
          ref={capstoneRef}
          style={{ opacity: 0, pointerEvents: 'none' }}
          className="pointer-events-none absolute inset-x-0 bottom-6 z-20 px-4 will-change-[transform,opacity] sm:bottom-8"
        >
          {capstoneCard}
        </div>

        {/* Main Content Container */}
        <div className="relative z-20 mx-auto flex h-full w-full max-w-6xl flex-col justify-between gap-1.5 px-3.5 sm:gap-2 sm:px-6 lg:px-8">
          {/* Editorial Asymmetric Header + Synchronized Selector Controls */}
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div
              ref={headerBoxRef}
              style={{ opacity: 0 }}
              className="arch-surface-dark min-w-0 px-3.5 py-2 text-[#F7F6F2] will-change-[transform,opacity] sm:px-4 sm:py-2.5"
            >
              {/* Beat 1: Eyebrow + Hairline Draw */}
              <div
                ref={eyebrowRef}
                style={{ opacity: 0 }}
                className="flex items-center gap-2.5 will-change-[transform,opacity]"
              >
                <span className="font-mono text-[10.5px] font-bold tracking-[0.16em] text-[#5EEAD4] uppercase">
                  {t.arsenal.chapterEyebrow}
                </span>
                <span
                  ref={eyebrowLineRef}
                  aria-hidden="true"
                  className="h-px w-12 origin-left bg-[#5EEAD4]/75 will-change-transform"
                />
              </div>

              {/* Beat 2 & 3: Independent Display Headline Lines (Clip-Path Mask Reveal) */}
              <h2 className="font-display mt-0.5 text-base leading-[1.08] font-extrabold tracking-[-0.03em] text-[#FAF9F5] sm:text-xl lg:text-[22px]">
                <span
                  ref={headlineLine1Ref}
                  style={{ opacity: 0 }}
                  className="inline-block will-change-[transform,opacity,clip-path]"
                >
                  {t.arsenal.title}
                </span>{' '}
                <span
                  ref={headlineLine2Ref}
                  style={{ opacity: 0 }}
                  className="inline-block text-[#D8F3EE] will-change-[transform,opacity,clip-path]"
                >
                  — {headlineLine2Text}
                </span>
              </h2>

              {/* Beat 4: Subtitle */}
              <p
                ref={subtitleRef}
                style={{ opacity: 0 }}
                className="mt-1 text-[11.5px] leading-[1.45] text-slate-200 will-change-[transform,opacity] sm:text-xs"
              >
                {t.arsenal.subtitle}
              </p>
            </div>

            {/* Beat 5: Controls & GitHub Sync Bar (Visible on BOTH Desktop & Mobile) */}
            <div
              ref={controlsBarRef}
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="arch-surface-light flex shrink-0 flex-wrap items-center justify-between gap-2 px-2.5 py-2 will-change-[transform,opacity] sm:flex-col sm:items-end sm:px-3"
            >
              {githubBadges}
              {selectorControls}
            </div>
          </div>

          {/* DESKTOP: 3D Curved Arc Orbital Project Showcase */}
          <div
            ref={carouselStageRef}
            style={{
              opacity: 0,
              pointerEvents: 'none',
              perspective: '1750px',
              perspectiveOrigin: '50% 48%',
            }}
            className="relative hidden min-h-0 flex-1 overflow-visible will-change-[transform,opacity] md:block"
          >
            <div className="relative h-full w-full origin-center scale-[0.76] lg:scale-[0.82] xl:scale-[0.88]">
              {PORTFOLIO_PROJECTS.map((project, index) => (
                <ArcProjectSlide
                  key={project.id}
                  project={project}
                  index={index}
                  arcIndex={arcIndex}
                  repoMap={repoMap}
                  isActive={activeProjectIndex === index}
                  reducedMotion={prefersReducedMotion}
                  onSelect={scrollToProject}
                  onOpenDetail={handleOpenDetail}
                  onHoverChange={onHoverProject}
                />
              ))}
            </div>
          </div>

          {/* MOBILE (< 768px): Active Project Card (Scrollable safety if tiny height) */}
          <div
            ref={mobileCardRef}
            style={{ opacity: 0, pointerEvents: 'none' }}
            className="my-auto flex min-h-0 flex-1 flex-col justify-center overflow-y-auto py-1 will-change-[transform,opacity] md:hidden"
          >
            <ProjectCard
              project={activeProject}
              repoMap={repoMap}
              highlighted
              index={activeProjectIndex}
              onOpenDetail={handleOpenDetail}
              disableEntryMotion
            />
          </div>
        </div>
      </div>

      {/* Native <dialog> Case Study & Live Preview Modal */}
      <ProjectDetailModal
        project={selectedProject}
        repoMap={repoMap}
        onClose={handleCloseDetail}
      />
    </section>
  );
}

export default ChapterArsenal;