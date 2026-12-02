import { Activity, Bot, Code2, Cpu, Layers, Server, Terminal } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import { SKILL_GROUPS } from '../data/cvData';
import {
  mountPinnedStage,
  type PinnedStageContext,
  range01,
  smootherstep,
} from '../three/pinnedStage';
import {
  createPlaneFlybyScene,
  type RocketAnchorState,
} from '../three/planeFlybyScene';
import {
  applyEyebrowReveal,
  applyHeadlineMaskReveal,
  applyStaggerReveal,
  clampSafeZone,
  dampAnchor,
} from '../three/textChoreography';
import type { Language } from '../types/portfolio';


const GROUP_ICONS: Record<string, () => ReactNode> = {
  'frontend-ui': () => <Code2 className="size-3.5 shrink-0" aria-hidden="true" />,
  'backend-data': () => <Layers className="size-3.5 shrink-0" aria-hidden="true" />,
  'realtime-payments': () => <Activity className="size-3.5 shrink-0" aria-hidden="true" />,
  'cloud-containers': () => <Server className="size-3.5 shrink-0" aria-hidden="true" />,
  'linux-ha-obs': () => <Terminal className="size-3.5 shrink-0" aria-hidden="true" />,
  'ai-integration': () => <Cpu className="size-3.5 shrink-0" aria-hidden="true" />,
};

interface SpotlightCopy {
  modeRcaLabel: string;
  modeConsultantLabel: string;
  modeGroupAria: string;
  statusIdle: string;
  statusTriaging: string;
  statusResolved: string;
  rcaFinding: string;
  consultantBadge: string;
  consultantHeading: string;
  consultantFlow: readonly { step: string; detail: string }[];
  consultantOutcome: string;
  sloganLine1: string;
  sloganLine2: string;
  sloganSubtitle: string;
}

const AI_SPOTLIGHT_COPY: Record<Language, SpotlightCopy> = {
  en: {
    modeRcaLabel: 'Incident RCA (-95%)',
    modeConsultantLabel: 'AI Coding Workflow',
    modeGroupAria: 'AI engineering capability modes',
    statusIdle: 'Ready to trace',
    statusTriaging: 'Correlating Prometheus, ELK & DB telemetry…',
    statusResolved: 'Root cause isolated in under 1m (-95%)',
    rcaFinding:
      'Correlated cache TTL drift against API latency spike -> verified remediation playbook in under 1 minute.',
    consultantBadge: 'CLAUDE · CURSOR · GEMINI · AGENTIC WORKFLOW',
    consultantHeading: 'Agentic Codebase Architecture & AI-Assisted Engineering',
    consultantFlow: [
      {
        step: '01 · Codebase Context',
        detail:
          'Maps full-stack contracts across repos to keep React 19, Spring Boot 4 & SQL strictly typed.',
      },
      {
        step: '02 · Multi-Agent Execution',
        detail:
          'Orchestrates parallel feature delivery, WebGL/SQL optimization & Playwright E2E suites.',
      },
      {
        step: '03 · Review & CI/CD',
        detail:
          'Audits security edge cases, enforces lint/type gates & accelerates shipping velocity by 3×.',
      },
    ],
    consultantOutcome:
      'Production AI-assisted engineering workflow delivering rapid Full-Stack velocity with zero type or lint regressions.',
    sloganLine1: 'FULL-STACK VELOCITY',
    sloganLine2: 'CLOUD & AI ALTITUDE',
    sloganSubtitle:
      'React 19 · Next.js 16 · Spring Boot 4 · Laravel 12 · Linux HA · Google Gemini AI',
  },
  vi: {
    modeRcaLabel: 'Truy Vết Sự Cố (-95%)',
    modeConsultantLabel: 'Hỗ Trợ AI Coding',
    modeGroupAria: 'Chế độ trình diễn kỹ nghệ ứng dụng AI',
    statusIdle: 'Sẵn sàng phân tích',
    statusTriaging: 'Đang đối chiếu telemetry Prometheus, ELK & CSDL…',
    statusResolved: 'Khoanh vùng nguyên nhân dưới 1 phút (-95%)',
    rcaFinding:
      'Đối chiếu độ lệch cache TTL với đỉnh độ trễ API -> đề xuất phương án khắc phục dưới 1 phút.',
    consultantBadge: 'CLAUDE · CURSOR · GEMINI · AGENTIC WORKFLOW',
    consultantHeading: 'Kiến Trúc & Lập Trình Tăng Tốc Cùng AI Agent',
    consultantFlow: [
      {
        step: '01 · Ngữ cảnh Codebase',
        detail:
          'Đồng bộ kiến trúc đa repo, giữ chặt chuẩn kiểu dữ liệu giữa React 19, Spring Boot 4 & CSDL.',
      },
      {
        step: '02 · Đa Tác Tử (Multi-Agent)',
        detail:
          'Điều phối song song viết code, tối ưu hiệu năng WebGL/SQL và tự động hóa kiểm thử Playwright.',
      },
      {
        step: '03 · Review & CI/CD',
        detail:
          'Rà soát bảo mật, chuẩn hóa clean code và tăng tốc độ bàn giao tính năng gấp 3 lần.',
      },
    ],
    consultantOutcome:
      'Ứng dụng thực chiến quy trình AI Coding & Multi-Agent giúp phát triển sản phẩm nhanh, chuẩn kiến trúc và sạch lỗi.',
    sloganLine1: 'KỸ NGHỆ FULL-STACK',
    sloganLine2: 'HẠ TẦNG CLOUD & AI',
    sloganSubtitle:
      'React 19 · Next.js 16 · Spring Boot 4 · Laravel 12 · Linux HA · Google Gemini AI',
  },
};

export interface ChapterSkillsProps {
  onSimPhaseChange?: (phase: 'idle' | 'triaging' | 'resolved') => void;
}

const ENGINEERING_GROUPS = SKILL_GROUPS.filter((g) => g.track === 'engineering');
const OPS_GROUPS = SKILL_GROUPS.filter((g) => g.track === 'operations');
const ALL_ORDERED_GROUPS = [...ENGINEERING_GROUPS, ...OPS_GROUPS];

export function ChapterSkills({ onSimPhaseChange }: ChapterSkillsProps = {}) {
  const { lang, t, pick } = usePreferences();
  const copy = AI_SPOTLIGHT_COPY[lang];
  const prefersReducedMotion = Boolean(useReducedMotion());

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Act 1: 3D-Rocket-Tethered Editorial Intro refs (0 React re-renders during scroll)
  const sloganOverlayRef = useRef<HTMLDivElement | null>(null);
  const sloganCardRef = useRef<HTMLDivElement | null>(null);
  const sloganEyebrowRef = useRef<HTMLDivElement | null>(null);
  const sloganLineRef = useRef<HTMLSpanElement | null>(null);
  const sloganHead1Ref = useRef<HTMLSpanElement | null>(null);
  const sloganHead2Ref = useRef<HTMLSpanElement | null>(null);
  const sloganSubRef = useRef<HTMLParagraphElement | null>(null);
  const tetherLineRef = useRef<SVGLineElement | null>(null);
  const tetherDotRef = useRef<SVGCircleElement | null>(null);
  const tetherPulseRef = useRef<SVGCircleElement | null>(null);

  // Act 2: Rocket-Altitude Waterfall Stream refs (8 sequential beats flowing top -> center -> bottom exit)
  const conveyorWrapRef = useRef<HTMLDivElement | null>(null);
  const waterfallCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headerEyebrowRef = useRef<HTMLDivElement | null>(null);
  const headerLineRef = useRef<HTMLSpanElement | null>(null);
  const headerTitle1Ref = useRef<HTMLSpanElement | null>(null);
  const headerTitle2Ref = useRef<HTMLSpanElement | null>(null);
  const headerSubRef = useRef<HTMLParagraphElement | null>(null);

  // Raw and exponentially-damped 3D rocket projection
  const targetRocketRef = useRef<RocketAnchorState>({
    xPct: 36,
    yPct: 58,
    noseXPct: 36,
    noseYPct: 44,
    altitudeT: 0,
  });
  const dampedRocketRef = useRef({
    noseXPct: 36,
    noseYPct: 44,
    cardX: 48,
    cardY: 160,
    initialized: false,
    lastTs: 0,
  });
  const latestProgressRef = useRef(0);

  const hasAutoTriggeredRef = useRef(false);
  const simTimerRef = useRef<number | null>(null);
  const onSimPhaseChangeRef = useRef(onSimPhaseChange);
  useEffect(() => {
    onSimPhaseChangeRef.current = onSimPhaseChange;
  }, [onSimPhaseChange]);

  const [simPhase, setSimPhase] = useState<'idle' | 'triaging' | 'resolved'>(() =>
    prefersReducedMotion ? 'resolved' : 'idle',
  );

  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) {
        window.clearTimeout(simTimerRef.current);
      }
    };
  }, []);

  const runRcaSimulation = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    setSimPhase('triaging');
    onSimPhaseChangeRef.current?.('triaging');
    simTimerRef.current = window.setTimeout(() => {
      simTimerRef.current = null;
      setSimPhase('resolved');
      onSimPhaseChangeRef.current?.('resolved');
    }, 900);
  }, []);

  const triggerAutoSim = useCallback(() => {
    if (hasAutoTriggeredRef.current) return;
    hasAutoTriggeredRef.current = true;
    runRcaSimulation();
  }, [runRcaSimulation]);

  const syncRocketAndChoreography = useCallback(
    (p: number) => {
      const stage = stageRef.current;
      const overlay = sloganOverlayRef.current;
      const card = sloganCardRef.current;

      const now = performance.now();
      const prevTs = dampedRocketRef.current.lastTs || now - 16;
      const dt = Math.min(Math.max((now - prevTs) / 1000, 0.001), 0.05);
      dampedRocketRef.current.lastTs = now;

      const anchor = targetRocketRef.current;
      const rawNoseX = anchor.noseXPct ?? anchor.xPct;
      const rawNoseY = anchor.noseYPct ?? anchor.yPct;

      dampedRocketRef.current.noseXPct = dampAnchor(
        dampedRocketRef.current.noseXPct,
        rawNoseX,
        9.0,
        dt,
      );
      dampedRocketRef.current.noseYPct = dampAnchor(
        dampedRocketRef.current.noseYPct,
        rawNoseY,
        9.0,
        dt,
      );

      // Act 1: 3D-Rocket-Anchored Editorial Intro — stays visible during liftoff below the clouds (0.00 -> 0.43)
      if (overlay && card && stage) {
        const enterContainer = Math.max(p < 0.03 ? 0.96 : 0, smootherstep(range01(p, 0.0, 0.06)));
        const exitContainer = 1 - smootherstep(range01(p, 0.35, 0.43));
        const containerOpacity = enterContainer * exitContainer;
        overlay.style.opacity = containerOpacity.toFixed(3);

        const w = stage.clientWidth || window.innerWidth;
        const h = stage.clientHeight || window.innerHeight;
        const isMobile = w < 768;

        const rx = clampSafeZone((dampedRocketRef.current.noseXPct / 100) * w, 28, w - 28);
        const ry = clampSafeZone((dampedRocketRef.current.noseYPct / 100) * h, 84, h - 64);

        const cardW = card.offsetWidth || (isMobile ? Math.min(w - 32, 344) : 450);
        const cardH = card.offsetHeight || 190;

        let targetX: number;
        let targetY: number;

        if (isMobile) {
          targetX = clampSafeZone((w - cardW) * 0.5, 16, w - cardW - 16);
          targetY = clampSafeZone(80, 74, h - cardH - 28);
        } else {
          const placeRight = rx < w * 0.54;
          const gap = 58;
          const rawX = placeRight ? rx + gap : rx - gap - cardW;
          targetX = clampSafeZone(rawX, 28, w - cardW - 28);
          targetY = clampSafeZone(ry - cardH * 0.45, 86, h - cardH - 36);
        }

        if (!dampedRocketRef.current.initialized || isMobile) {
          dampedRocketRef.current.cardX = targetX;
          dampedRocketRef.current.cardY = targetY;
          dampedRocketRef.current.initialized = true;
        } else {
          dampedRocketRef.current.cardX = dampAnchor(
            dampedRocketRef.current.cardX,
            targetX,
            7.5,
            dt,
          );
          dampedRocketRef.current.cardY = dampAnchor(
            dampedRocketRef.current.cardY,
            targetY,
            7.5,
            dt,
          );
        }

        const exitDriftY = (1 - exitContainer) * 32;
        const finalX = dampedRocketRef.current.cardX;
        const finalY = dampedRocketRef.current.cardY + exitDriftY;
        card.style.transform = `translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0)`;


        const attachX = rx < finalX ? finalX : finalX + cardW;
        const attachY = finalY + cardH * 0.36;
        const tetherAlpha = containerOpacity * smootherstep(range01(p, 0.02, 0.08));

        if (tetherLineRef.current) {
          tetherLineRef.current.setAttribute('x1', rx.toFixed(1));
          tetherLineRef.current.setAttribute('y1', ry.toFixed(1));
          tetherLineRef.current.setAttribute('x2', attachX.toFixed(1));
          tetherLineRef.current.setAttribute('y2', attachY.toFixed(1));
          tetherLineRef.current.style.opacity = isMobile ? '0' : (tetherAlpha * 0.72).toFixed(3);
        }
        if (tetherDotRef.current) {
          tetherDotRef.current.setAttribute('cx', rx.toFixed(1));
          tetherDotRef.current.setAttribute('cy', ry.toFixed(1));
          tetherDotRef.current.style.opacity = isMobile ? '0' : tetherAlpha.toFixed(3);
        }
        if (tetherPulseRef.current) {
          tetherPulseRef.current.setAttribute('cx', rx.toFixed(1));
          tetherPulseRef.current.setAttribute('cy', ry.toFixed(1));
          tetherPulseRef.current.style.opacity = isMobile ? '0' : (tetherAlpha * 0.45).toFixed(3);
        }
      }

      // Sequential Act 1 Rocket Intro Typography (visible during liftoff below clouds, exits as shuttle clears cloud deck)
      applyEyebrowReveal(sloganEyebrowRef.current, sloganLineRef.current, p, 0.01, 0.1, {
        exitStart: 0.35,
        exitEnd: 0.43,
      });
      applyHeadlineMaskReveal(sloganHead1Ref.current, p, 0.05, 0.14, {
        offsetY: 22,
        exitStart: 0.35,
        exitEnd: 0.43,
      });
      applyHeadlineMaskReveal(sloganHead2Ref.current, p, 0.09, 0.18, {
        offsetY: 24,
        exitStart: 0.35,
        exitEnd: 0.43,
      });
      applyStaggerReveal(sloganSubRef.current, p, 0.14, 0.24, {
        offsetY: 14,
        exitStart: 0.35,
        exitEnd: 0.43,
      });

      // Act 2: Continuous Sky-Layer Waterfall — starts ONLY AFTER Act 1 exits cleanly (p >= 0.44),
      // scrubs 8 layers smoothly across [0.45..0.79], rests in Settled Dwell [0.79..0.89], then exits [0.89..0.95]
      const isDesktop = (stage?.clientWidth || window.innerWidth) >= 768;
      const rocketDriftX = isDesktop
        ? clampSafeZone((dampedRocketRef.current.noseXPct - 36) * 0.22, -10, 10)
        : 0;

      if (conveyorWrapRef.current) {
        const enterAlpha = smootherstep(range01(p, 0.44, 0.5));
        const exitAlpha = 1 - smootherstep(range01(p, 0.89, 0.95));
        conveyorWrapRef.current.style.opacity = (enterAlpha * exitAlpha).toFixed(3);
      }

      const stageH = stage?.clientHeight || window.innerHeight;
      // Guaranteed non-overlapping vertical spacing between consecutive sky layers
      const layerSpacing = Math.max(270, Math.round(stageH * 0.38));
      // Layer 7 (2-tier AI Spotlight) is ~2x taller than skill cards, so give it extra clearance above Layer 6
      const spotlightGap = Math.max(155, Math.round(stageH * 0.19));
      const totalLayers = 8; // 0: Header, 1..6: Skill Groups, 7: AI Spotlight
      const streamT = range01(p, 0.45, 0.79);
      // Travel from layer 0 entering top (-stageH*0.48) to layer 7 resting cleanly in upper-center
      const totalTravel = layerSpacing * (totalLayers - 1) + spotlightGap + stageH * 0.52;
      const headY = -stageH * 0.48 + streamT * totalTravel;

      for (let idx = 0; idx < totalLayers; idx += 1) {
        const el = waterfallCardRefs.current[idx];
        if (!el) continue;
        // Layer 0 leads downward first, followed by 1..7 spaced strictly by `layerSpacing` (+ extra clearance for taller Layer 7)
        const y = headY - idx * layerSpacing - (idx === 7 ? spotlightGap : 0);
        // Soft atmospheric cloud-band fade as each layer enters top / exits bottom
        const normDist = Math.abs(y) / (stageH * 0.44);
        const opacity = Math.max(0, Math.min(1, 1 - Math.pow(Math.max(0, normDist - 0.35) / 0.65, 1.8)));
        // Subtle horizontal cloud stagger kept safely inside viewport margins
        const cloudDriftX = isDesktop ? (idx % 2 === 0 ? -8 : 8) + rocketDriftX : 0;

        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(${cloudDriftX.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
      }

      // Keep Header internal typography crisp once layer 0 enters above the clouds
      applyEyebrowReveal(headerEyebrowRef.current, headerLineRef.current, p, 0.45, 0.5, {
        exitStart: 0.89,
        exitEnd: 0.95,
      });
      applyHeadlineMaskReveal(headerTitle1Ref.current, p, 0.46, 0.51, {
        offsetY: 16,
        exitStart: 0.89,
        exitEnd: 0.95,
      });
      applyHeadlineMaskReveal(headerTitle2Ref.current, p, 0.47, 0.52, {
        offsetY: 18,
        exitStart: 0.89,
        exitEnd: 0.95,
      });
      applyStaggerReveal(headerSubRef.current, p, 0.48, 0.53, {
        offsetY: 12,
        exitStart: 0.89,
        exitEnd: 0.95,
      });

      if (p >= 0.72 && !hasAutoTriggeredRef.current) {
        triggerAutoSim();
      }
    },
    [triggerAutoSim],
  );

  const createScene = useCallback(
    (ctx: PinnedStageContext) =>
      createPlaneFlybyScene(ctx, 'night', (anchor: RocketAnchorState) => {
        targetRocketRef.current = anchor;
        syncRocketAndChoreography(latestProgressRef.current);
      }),
    [syncRocketAndChoreography],
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      onSimPhaseChangeRef.current?.('resolved');
      return undefined;
    }
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    return mountPinnedStage({
      canvas,
      section,
      shadows: false,
      smoothing: 10,
      create: createScene,
      onProgress: (p) => {
        latestProgressRef.current = p;
        syncRocketAndChoreography(p);
      },
    });
  }, [prefersReducedMotion, createScene, syncRocketAndChoreography]);

  const titleLine1 = lang === 'vi' ? 'Full-Stack, Cloud' : 'Full-Stack, Cloud';
  const titleLine2 = lang === 'vi' ? '& Tích Hợp AI' : '& AI Engineering';

  // Reusable AI-Powered Engineering Interactive Panel
  const aiPanelNode = (
    <div className="space-y-2.5">
      {/* Tier 1: Incident RCA (-95%) */}
      <div className="arch-surface-dark px-4 py-2.5 text-[#F7F6F2]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/14 pb-2">
          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
            <Bot className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.modeRcaLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-[4px] border border-white/14 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tracking-[0.1em] text-[#CBD5E1] uppercase">
              GEMINI SDK
            </span>
            <button
              type="button"
              onClick={runRcaSimulation}
              disabled={simPhase === 'triaging'}
              className="inline-flex min-h-6 cursor-pointer items-center rounded-[4px] border border-[#2DD4BF]/40 bg-[#0F766E]/25 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-[0.08em] text-[#5EEAD4] uppercase transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#2DD4BF] hover:bg-[#0F766E] hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              {simPhase === 'resolved'
                ? t.aiopsSimulator.resetLabel
                : simPhase === 'triaging'
                  ? t.aiopsSimulator.runningLabel
                  : t.aiopsSimulator.triggerLabel}
            </button>
          </div>
        </div>

        <div className="mt-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#5EEAD4]">
              <Activity className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                {simPhase === 'resolved'
                  ? copy.statusResolved
                  : simPhase === 'triaging'
                    ? copy.statusTriaging
                    : copy.statusIdle}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 border-y border-white/12 py-2">
            <div>
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-[#CBD5E1]">{t.aiopsSimulator.mttrBeforeLabel}</span>
                <span className="font-bold text-[#FBBF24] tabular-nums">30m</span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-[2px] bg-white/12">
                <div className="h-full w-full bg-[#B45309]" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-[#F7F6F2]">{t.aiopsSimulator.mttrAfterLabel}</span>
                <span className="font-bold text-[#5EEAD4] tabular-nums">&lt; 1m (-95%)</span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-[2px] bg-white/12">
                <div
                  className="h-full w-full origin-left bg-[#2DD4BF] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                  style={{
                    transform: `scaleX(${simPhase === 'resolved' ? 0.08 : simPhase === 'triaging' ? 0.48 : 1
                      })`,
                  }}
                />
              </div>
            </div>
          </div>

          <p className="font-mono text-[11px] leading-snug text-[#D8DEE9]">
            {copy.rcaFinding}
          </p>
        </div>
      </div>

      {/* Tier 2: AI Coding & Agentic Engineering */}
      <div className="arch-surface-dark px-4 py-2.5 text-[#F7F6F2]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/14 pb-2">
          <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
            <Code2 className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.modeConsultantLabel}</span>
          </span>
          <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#CBD5E1] uppercase">
            {copy.consultantBadge}
          </span>
        </div>

        <div className="mt-2.5 space-y-2">
          <p className="font-display text-xs font-bold tracking-tight text-white">
            {copy.consultantHeading}
          </p>

          <ol role="list" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {copy.consultantFlow.map((item) => (
              <li key={item.step} className="border-l border-[#2DD4BF]/35 pl-2.5">
                <span className="font-mono text-[9.5px] font-bold tracking-[0.1em] text-[#5EEAD4] uppercase">
                  {item.step}
                </span>
                <p className="mt-0.5 text-[11px] leading-snug text-[#D8DEE9]">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>

          <p className="border-t border-white/12 pt-2 font-mono text-[10.5px] leading-snug text-[#CBD5E1]">
            {copy.consultantOutcome}
          </p>
        </div>
      </div>
    </div>
  );

  const reducedMotionNode = (
    <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl pt-1">
        <div className="editorial-eyebrow text-[11px] font-bold text-[#5EEAD4]">
          {t.skills.chapterEyebrow}
        </div>
        <h2 className="editorial-display mt-2 text-2xl font-extrabold text-[#F8FAFC] sm:text-4xl">
          <span>{titleLine1}</span>{' '}
          <span className="text-[#5EEAD4]">{titleLine2}</span>
        </h2>
        <p className="editorial-body mt-1.5 text-xs font-medium text-[#CBD5E1] sm:text-sm">
          {t.skills.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-7">
        <div className="flex flex-col gap-4 lg:col-span-7">
          {[
            { key: 'engineering', heading: t.skills.trackEngineering, groups: ENGINEERING_GROUPS, startIdx: 0 },
            { key: 'operations', heading: t.skills.trackOperations, groups: OPS_GROUPS, startIdx: ENGINEERING_GROUPS.length },
          ].map(({ key, heading, groups, startIdx }) => (
            <div key={key}>
              <div className="mb-1.5 flex items-center justify-between border-b border-white/18 pb-1.5">
                <h3 className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
                  {heading}
                </h3>
                <span className="font-mono text-[10px] text-[#94A3B8]">
                  0{startIdx + 1} – 0{startIdx + groups.length}
                </span>
              </div>
              <ol role="list" className="divide-y divide-white/12">
                {groups.map((group, idx) => {
                  const globalIdx = startIdx + idx;
                  const renderIcon = GROUP_ICONS[group.id] ?? (() => <Layers className="size-3.5" />);
                  return (
                    <li key={group.id} className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-12 sm:items-baseline sm:gap-3">
                      <div className="flex items-center gap-2 sm:col-span-5">
                        <span className="font-mono text-[10px] font-semibold text-[#94A3B8]">
                          0{globalIdx + 1}
                        </span>
                        <span className="text-[#5EEAD4]">{renderIcon()}</span>
                        <h4 className="text-xs font-bold text-[#F8FAFC] sm:text-[13px]">
                          {pick(group.title)}
                        </h4>
                      </div>
                      <ul role="list" className="flex flex-wrap gap-1.5 sm:col-span-7">
                        {group.items.map((item) => (
                          <li key={item} className="rounded border border-white/16 bg-white/[0.05] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#E2E8F0]">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
        <div className="lg:col-span-5 lg:pt-2">{aiPanelNode}</div>
      </div>
    </div>
  );

  if (prefersReducedMotion) {
    return (
      <section
        id="skills"
        aria-label={t.skills.title}
        style={{ background: 'linear-gradient(180deg, #0D1424 0%, #0B111E 100%)' }}
        className="relative z-10 flex h-dvh w-full items-center overflow-y-auto pt-16 pb-6"
      >
        {reducedMotionNode}
      </section>
    );
  }

  return (
    <section
      id="skills"
      ref={sectionRef}
      aria-label={t.skills.title}
      className="relative z-10 h-[270dvh] w-full scroll-mt-16 bg-[#0B111E]"
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-dvh w-full items-center overflow-hidden pt-16 pb-4"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full will-change-[opacity]"
        />

        {/* Act 1: 3D-Rocket-Anchored Progressive Editorial Intro Overlay */}
        <div
          ref={sloganOverlayRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 will-change-[opacity]"
        >
          {/* Crisp SVG Hairline Tether pinned to 3D Rocket nose projection (Desktop) */}
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
            <line
              ref={tetherLineRef}
              stroke="#14B8A6"
              strokeWidth="1"
              strokeDasharray="3 4"
              style={{ opacity: 0 }}
            />
            <circle
              ref={tetherPulseRef}
              r="8"
              fill="none"
              stroke="#14B8A6"
              strokeWidth="1"
              style={{ opacity: 0 }}
            />
            <circle
              ref={tetherDotRef}
              r="3"
              fill="#5EEAD4"
              stroke="#0B111E"
              strokeWidth="1.5"
              style={{ opacity: 0 }}
            />
          </svg>

          <div
            ref={sloganCardRef}
            style={{
              transform: 'translate3d(40px, 160px, 0)',
              borderLeft: '2px solid #2DD4BF',
            }}
            className="arch-surface-dark absolute left-0 top-0 max-w-[min(90vw,28rem)] px-5 py-4 text-left text-[#F7F6F2] will-change-transform sm:px-6 sm:py-5"
          >
            {/* 1. Eyebrow + Hairline Draw + Live Rocket Altitude */}
            <div className="flex items-center justify-between gap-3">
              <div
                ref={sloganEyebrowRef}
                style={{ opacity: 0 }}
                className="editorial-eyebrow text-[10.5px] font-bold text-[#5EEAD4] will-change-[transform,opacity]"
              >
                {t.skills.chapterEyebrow}
              </div>
            </div>
            <span
              ref={sloganLineRef}
              aria-hidden="true"
              style={{ opacity: 0, transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
              className="mt-2 block h-px w-full bg-white/22 will-change-[transform,opacity]"
            />

            {/* 2. Independent 2-Line Display Headline */}
            <p className="editorial-display mt-3 text-xl font-extrabold text-white sm:text-3xl">
              <span
                ref={sloganHead1Ref}
                style={{ opacity: 0 }}
                className="block will-change-[transform,opacity,clip-path]"
              >
                {copy.sloganLine1}
              </span>
              <span
                ref={sloganHead2Ref}
                style={{ opacity: 0 }}
                className="mt-0.5 block text-[#5EEAD4] will-change-[transform,opacity,clip-path]"
              >
                {copy.sloganLine2}
              </span>
            </p>

            {/* 3. Subtitle */}
            <p
              ref={sloganSubRef}
              style={{ opacity: 0 }}
              className="mt-2 font-mono text-[11px] font-medium leading-relaxed text-[#CBD5E1] will-change-[transform,opacity] sm:text-xs"
            >
              {copy.sloganSubtitle}
            </p>
          </div>
        </div>

        {/* Bottom Horizon Contrast Gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20"
          style={{
            background:
              'linear-gradient(0deg, #0B111E 0%, rgba(11,17,30,0.6) 50%, transparent 100%)',
          }}
        />

        {/* Act 2: Rocket-Altitude Waterfall Stream (starts after rocket clears cloud layer) */}
        <div
          ref={conveyorWrapRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-x-0 top-16 bottom-0 z-20 flex items-center justify-center overflow-hidden px-4 sm:px-6 lg:justify-end lg:pr-14 xl:pr-20"
        >

          <div className="relative flex h-full w-full max-w-xl items-center justify-center">
            {/* Beat 0: Chapter 03 Editorial Sky Masthead (box-free floating over sky) */}
            <div
              ref={(el) => {
                waterfallCardRefs.current[0] = el;
              }}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-0 px-2 py-2 text-left will-change-[transform,opacity]"
            >
              <div className="flex items-center gap-3">
                <div
                  ref={headerEyebrowRef}
                  style={{ opacity: 0 }}
                  className="editorial-eyebrow text-[11px] font-bold text-[#5EEAD4] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] will-change-[transform,opacity]"
                >
                  {t.skills.chapterEyebrow}
                </div>
                <span
                  ref={headerLineRef}
                  aria-hidden="true"
                  style={{ opacity: 0, transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
                  className="h-px flex-1 bg-white/25 will-change-[transform,opacity]"
                />
              </div>
              <h2 className="editorial-display mt-2 text-3xl font-extrabold text-[#F8FAFC] drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)] will-change-[transform,opacity] sm:text-4xl">
                <span
                  ref={headerTitle1Ref}
                  style={{ opacity: 0 }}
                  className="inline-block will-change-[transform,opacity,clip-path]"
                >
                  {titleLine1}
                </span>{' '}
                <span
                  ref={headerTitle2Ref}
                  style={{ opacity: 0 }}
                  className="inline-block text-[#5EEAD4] will-change-[transform,opacity,clip-path]"
                >
                  {titleLine2}
                </span>
              </h2>
              <p
                ref={headerSubRef}
                style={{ opacity: 0 }}
                className="editorial-body mt-1.5 text-xs font-medium text-[#E2E8F0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] will-change-[transform,opacity] sm:text-sm"
              >
                {t.skills.subtitle}
              </p>
            </div>

            {/* Beats 1..6: Weightless Sky-Band Skill Layers (cloud-like typography drifting over night sky, NO stacked boxes) */}
            {ALL_ORDERED_GROUPS.map((group, groupIdx) => {
              const renderIcon = GROUP_ICONS[group.id] ?? (() => <Layers className="size-4" />);
              const trackLabel =
                group.track === 'engineering' ? t.skills.trackEngineering : t.skills.trackOperations;
              const altKm = 18 + groupIdx * 16;
              return (
                <div
                  key={group.id}
                  ref={(el) => {
                    waterfallCardRefs.current[groupIdx + 1] = el;
                  }}
                  style={{
                    opacity: 0,
                    background:
                      'radial-gradient(ellipse 88% 78% at 50% 50%, rgba(17, 17, 19, 0.72) 0%, rgba(17, 17, 19, 0.28) 68%, transparent 100%)',
                  }}
                  className="pointer-events-none absolute inset-x-0 px-4 py-4 text-left will-change-[transform,opacity] sm:px-6"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#5EEAD4] uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                      ALT {altKm} KM · {trackLabel}
                    </span>
                    <span className="h-px flex-1 bg-white/18" aria-hidden="true" />
                    <span className="font-mono text-[10px] font-semibold tabular-nums text-[#CBD5E1]">
                      0{groupIdx + 1} / 0{ALL_ORDERED_GROUPS.length}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2.5">
                    <span className="text-[#5EEAD4]">{renderIcon()}</span>
                    <h3 className="font-display text-lg font-extrabold text-[#F7F6F2] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-2xl">
                      {pick(group.title)}
                    </h3>
                  </div>

                  <p className="mt-1 text-xs font-medium leading-relaxed text-[#E2E8F0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-[13px]">
                    {pick(group.summary)}
                  </p>

                  <ul role="list" className="mt-2.5 flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="rounded-[4px] border border-white/18 bg-[#111113]/72 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#F7F6F2] backdrop-blur-xs"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}

            {/* Beat 7: Interactive AI-Powered Engineering Spotlight */}
            <div
              ref={(el) => {
                waterfallCardRefs.current[7] = el;
              }}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-0 will-change-[transform,opacity]"
            >
              {aiPanelNode}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ChapterSkills;
