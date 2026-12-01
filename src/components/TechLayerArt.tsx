import { Pause, Play } from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import { ScrambleBadgeText } from './KineticText';

export interface HeroCommandDeckArtProps {
  className?: string;
  compact?: boolean;
}

export interface OriginBlueprintArtProps {
  className?: string;
  variant?: 'full' | 'education' | 'mindset';
}

export interface BattleTopologyArtProps {
  activeStageIndex?: number;
  className?: string;
  compact?: boolean;
}

export type ChapterDividerVariant =
  | 'origin'
  | 'battleground'
  | 'projects'
  | 'skills'
  | 'contact';

export interface ChapterDividerArtProps {
  variant?: ChapterDividerVariant;
  className?: string;
}

interface ArchitectureLayer {
  index: string;
  titleEn: string;
  titleVi: string;
  primary: string;
  secondary: string;
}

const PRODUCT_ARCHITECTURE_LAYERS: readonly ArchitectureLayer[] = [
  {
    index: '01',
    titleEn: 'UI / UX',
    titleVi: 'UI / UX',
    primary: 'React 19 · Next.js 16',
    secondary: 'TypeScript · CWV 90+',
  },
  {
    index: '02',
    titleEn: 'Backend API',
    titleVi: 'Backend API',
    primary: 'Spring Boot 4 · Laravel 12',
    secondary: 'REST · JWT · RBAC',
  },
  {
    index: '03',
    titleEn: 'Realtime & DB',
    titleVi: 'Realtime & DB',
    primary: 'PostgreSQL · MySQL · Redis',
    secondary: 'STOMP WS · VietQR',
  },
  {
    index: '04',
    titleEn: 'Cloud & AI',
    titleVi: 'Cloud & AI',
    primary: 'Docker · Linux HA · CI/CD',
    secondary: 'Gemini AI SDK · 99.9%',
  },
];

/**
 * 1. HeroCommandDeckArt
 * Editorial End-to-End Product Architecture blueprint:
 * UI/UX -> Backend API -> Realtime & DB -> Cloud & AI
 * Clean 1px architectural hairlines, neutral obsidian drafting surface, single teal accent.
 */
export function HeroCommandDeckArt({
  className = '',
  compact = false,
}: HeroCommandDeckArtProps) {
  const { lang } = usePreferences();
  const shouldReduceMotion = useReducedMotion();

  return (
    <figure
      className={`relative overflow-hidden rounded-lg border border-slate-900/18 bg-[#10141B]/92 text-[#F5F7FA] ${
        compact ? 'p-3 sm:p-3.5' : 'p-4 sm:p-5'
      } ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(248, 250, 252, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(248, 250, 252, 0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <figcaption className="sr-only">
        {lang === 'vi'
          ? 'Sơ đồ kiến trúc sản phẩm đầu cuối gồm 4 lớp: Giao diện UI/UX, Backend API, Realtime & Cơ sở dữ liệu, Cloud & AI.'
          : 'End-to-end product architecture diagram across four layers: UI/UX, Backend API, Realtime and Database, and Cloud and AI.'}
      </figcaption>

      {/* Architectural Plate Header */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-1.5 rounded-full bg-[#14B8A6]"
          />
          <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#CBD5E1] uppercase">
            {lang === 'vi'
              ? 'KIẾN TRÚC SẢN PHẨM // END-TO-END'
              : 'PRODUCT ARCHITECTURE // END-TO-END'}
          </span>
        </div>
        <span className="font-mono text-[10px] font-medium tracking-[0.12em] text-[#5EEAD4] uppercase">
          {lang === 'vi' ? 'UI → API → DATA → CLOUD' : 'UI → API → DATA → CLOUD'}
        </span>
      </div>

      {/* Horizontal SVG Data Spine connecting the 4 architectural tiers */}
      <div className="relative mb-2.5 hidden sm:block" aria-hidden="true">
        <svg
          viewBox="0 0 640 24"
          className="h-5 w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <line
            x1="28"
            y1="12"
            x2="612"
            y2="12"
            stroke="rgba(226, 232, 240, 0.22)"
            strokeWidth="1"
          />
          <line
            x1="28"
            y1="12"
            x2="612"
            y2="12"
            stroke="#14B8A6"
            strokeOpacity="0.55"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          {[80, 240, 400, 560].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy={12} r={5} fill="#10141B" stroke="#14B8A6" strokeWidth="1.25" />
              <circle cx={cx} cy={12} r={1.8} fill="#5EEAD4" />
            </g>
          ))}
          {!shouldReduceMotion && (
            <motion.circle
              r="2.4"
              fill="#5EEAD4"
              animate={{ cx: [80, 560], opacity: [0, 1, 1, 0] }}
              transition={{
                duration: 3.4,
                repeat: Infinity,
                ease: [0.22, 1, 0.36, 1],
              }}
              cy={12}
            />
          )}
        </svg>
      </div>

      {/* 4-Stage Architectural Matrix (Hairline Divided) */}
      <ol
        role="list"
        className="grid grid-cols-2 divide-y divide-white/10 border border-white/12 bg-[#0B0E14]/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        {PRODUCT_ARCHITECTURE_LAYERS.map((layer) => (
          <li
            key={layer.index}
            className="flex flex-col justify-between gap-1.5 px-2.5 py-2.5 transition-colors duration-200 hover:bg-white/[0.03]"
          >
            <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
              <span className="font-bold tracking-[0.14em] text-[#5EEAD4]">{layer.index}</span>
              <span className="truncate font-semibold tracking-[0.08em] text-[#E2E8F0] uppercase">
                {lang === 'vi' ? layer.titleVi : layer.titleEn}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-semibold leading-snug text-white">
                {layer.primary}
              </p>
              <p className="mt-0.5 font-mono text-[9.5px] leading-snug text-[#94A3B8]">
                {layer.secondary}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {/* Bottom Engineering Guarantee Hairline */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[10px] text-[#CBD5E1]">
        <span>
          {lang === 'vi'
            ? 'Full-Stack Production · Tự chủ mã nguồn & Triển khai'
            : 'Full-Stack Production · End-to-End Ownership'}
        </span>
        <span className="text-[#5EEAD4]">Docker · CI/CD · 99.9% SLA</span>
      </div>
    </figure>
  );
}

/**
 * 2. OriginBlueprintArt
 * Editorial Educational & Strategic Progression Blueprint:
 * FPT Polytechnic (2021–2024, GPA 8.0/10) -> UIT – VNU-HCM (2025–Present, Expected 2027)
 */
export function OriginBlueprintArt({
  className = '',
  variant = 'full',
}: OriginBlueprintArtProps) {
  const { lang } = usePreferences();
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 105,
    damping: 26,
    mass: 0.35,
  });

  const yMid = useTransform(
    smoothProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [10, -10],
  );

  return (
    <div
      ref={containerRef}
      className={`scrolly-parallax-stage schematic-subgrid rounded-lg p-3.5 sm:p-4 ${className}`}
      aria-label={
        lang === 'vi'
          ? 'Sơ đồ học vấn FPT Polytechnic lên UIT ĐHQG-HCM và tư duy chiến lược'
          : 'Academic progression blueprint from FPT Polytechnic to UIT VNU-HCM and strategic mindset'
      }
    >
      <div className="relative z-20 mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-[var(--color-accent)]" />
          <span className="font-mono text-[10px] font-bold tracking-[0.15em] text-[var(--color-accent)] uppercase">
            {variant === 'mindset'
              ? 'STRATEGIC MATRIX // CHESS · ENDURANCE'
              : 'ORIGIN BLUEPRINT // FPT POLYTECHNIC → UIT VNU-HCM'}
          </span>
        </div>
        <span className="rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-ink-secondary)]">
          2021 → 2027 · GPA 8.0 / 10
        </span>
      </div>

      <motion.div
        style={{ y: yMid }}
        className="grid grid-cols-1 divide-y divide-[var(--color-border)] rounded border border-[var(--color-border)] bg-[var(--color-surface)]/90 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <div className="p-3">
          <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--color-accent)] uppercase">
            01 // FPT POLYTECHNIC
          </p>
          <p className="mt-1 text-xs font-bold text-[var(--color-ink)]">
            {lang === 'vi' ? 'Cử nhân Thực hành CNTT' : 'Associate Degree · Software'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[var(--color-ink-secondary)]">
            2021 – 2024 · GPA 8.0 / 10
          </p>
        </div>

        <div className="p-3">
          <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--color-accent)] uppercase">
            02 // UIT – VNU-HCM
          </p>
          <p className="mt-1 text-xs font-bold text-[var(--color-ink)]">
            {lang === 'vi' ? 'ĐH Công nghệ Thông tin' : 'B.S. Information Tech'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[var(--color-ink-secondary)]">
            {lang === 'vi' ? '2025 – Hiện tại · Dự kiến 2027' : '2025 – Present · Expected 2027'}
          </p>
        </div>

        <div className="p-3">
          <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--color-ink-muted)] uppercase">
            03 // {lang === 'vi' ? 'TƯ DUY HỆ THỐNG' : 'SYSTEMS MINDSET'}
          </p>
          <p className="mt-1 text-xs font-bold text-[var(--color-ink)]">
            {lang === 'vi' ? 'Cờ vua · Bóng đá · Chiến thuật' : 'Chess · Soccer · Strategy'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[var(--color-ink-secondary)]">
            Top Notch 2 English
          </p>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * 3. BattleTopologyArt
 * NDA-Safe Production Infrastructure Schematic (zero internal IPs or private domains).
 */
export function BattleTopologyArt({
  activeStageIndex = 0,
  className = '',
  compact = false,
}: BattleTopologyArtProps) {
  const { lang } = usePreferences();
  const safeStage = Math.max(0, Math.min(2, activeStageIndex));

  const stages = [
    {
      code: '01 // PRODUCTION INFRASTRUCTURE',
      focusEn: '29 Linux VMs · Keepalived VRRP HA (<2s) · 99.9% SLA',
      focusVi: '29 Máy chủ Linux · Keepalived VRRP HA (<2s) · 99.9% SLA',
    },
    {
      code: '02 // SECURITY & HARDENING',
      focusEn: 'Kernel Fail2ban (87K+ IPs) · Nginx WAF · Zero-Downtime Patching',
      focusVi: 'Fail2ban tầng Kernel (87K+ IP) · Nginx WAF · Vá nóng không downtime',
    },
    {
      code: '03 // OBSERVABILITY & AIOPS',
      focusEn: 'Ansible · GitLab CI/CD · ELK Stack · AI RCA (-95% MTTR)',
      focusVi: 'Ansible · GitLab CI/CD · ELK Stack · AI truy vết sự cố (-95% MTTR)',
    },
  ];

  const currentStage = stages[safeStage] ?? stages[0];

  return (
    <div
      className={`rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)]/92 ${
        compact ? 'p-3' : 'p-4'
      } ${className}`}
      aria-label={
        lang === 'vi'
          ? 'Sơ đồ kiến trúc hạ tầng sản xuất 29 máy chủ Linux (đã ẩn thông tin nội bộ)'
          : 'Production 29-VM Linux infrastructure architecture schematic'
      }
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2">
        <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--color-accent)] uppercase">
          {currentStage.code}
        </span>
        <span className="font-mono text-[10px] font-medium text-[var(--color-ink-secondary)]">
          {lang === 'vi' ? currentStage.focusVi : currentStage.focusEn}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {stages.map((st, idx) => {
          const active = idx === safeStage;
          return (
            <div
              key={st.code}
              className={`rounded border px-3 py-2 font-mono text-[10.5px] transition-colors duration-200 ${
                active
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/8 text-[var(--color-ink)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)]/60 text-[var(--color-ink-secondary)]'
              }`}
            >
              <p className="font-bold tracking-[0.1em]">{st.code}</p>
              <p className="mt-1 leading-relaxed">
                {lang === 'vi' ? st.focusVi : st.focusEn}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-[var(--color-border)] pt-2 font-mono text-[10px] text-[var(--color-ink-muted)]">
        <span>ALI CORP · 05/2026 – 10/2026</span>
        <span>99.9% PRODUCTION SLA</span>
      </div>
    </div>
  );
}

/**
 * 4. ChapterDividerArt
 * Editorial horizontal rule divider with scroll-driven hairline draw.
 */
export function ChapterDividerArt({
  variant = 'origin',
  className = '',
}: ChapterDividerArtProps) {
  const { lang } = usePreferences();
  const shouldReduceMotion = useReducedMotion();
  const dividerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: dividerRef,
    offset: ['start 92%', 'end 15%'],
  });

  const smoothDraw = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.3,
  });

  const pathLength = useTransform(
    smoothDraw,
    [0, 0.75],
    shouldReduceMotion ? [1, 1] : [0.15, 1],
  );

  const dividerMeta: Record<
    ChapterDividerVariant,
    { code: string; labelEn: string; labelVi: string }
  > = {
    origin: {
      code: '01 // PROLOGUE',
      labelEn: 'FULL-STACK & DEVOPS ENGINEERING',
      labelVi: 'KỸ SƯ FULL-STACK & DEVOPS',
    },
    skills: {
      code: '02 // SKILLS & AI',
      labelEn: 'DUAL-TRACK ARCHITECTURE & AI INTEGRATION',
      labelVi: 'NĂNG LỰC KÉP & TÍCH HỢP AI',
    },
    battleground: {
      code: '03 // EXPERIENCE',
      labelEn: 'PRODUCTION INFRASTRUCTURE · 29 LINUX VMs · 99.9% SLA',
      labelVi: 'HẠ TẦNG SẢN XUẤT · 29 MÁY CHỦ LINUX · 99.9% SLA',
    },
    projects: {
      code: '04 // PROJECTS',
      labelEn: '4 FULL-STACK PRODUCTS · 7 GITHUB REPOSITORIES',
      labelVi: '4 SẢN PHẨM FULL-STACK · 7 KHO MÃ NGUỒN',
    },
    contact: {
      code: '05 // CONTACT',
      labelEn: 'EDUCATION, CREDENTIALS & COLLABORATION',
      labelVi: 'HỌC VẤN, CHỨNG CHỈ & HỢP TÁC',
    },
  };

  const current = dividerMeta[variant];

  return (
    <div
      ref={dividerRef}
      aria-hidden="true"
      className={`no-print relative mx-auto my-0 max-w-7xl overflow-x-clip px-4 py-1.5 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="relative flex items-center justify-center py-1">
        <svg
          viewBox="0 0 1200 40"
          className="h-7 w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <line
            x1="20"
            y1="20"
            x2="1180"
            y2="20"
            stroke="var(--color-border)"
            strokeDasharray="3 6"
          />
          <motion.path
            d="M 40 20 H 520"
            stroke="var(--color-accent)"
            strokeWidth="1.25"
            style={{ pathLength }}
          />
          <motion.path
            d="M 1160 20 H 680"
            stroke="var(--color-accent)"
            strokeWidth="1.25"
            style={{ pathLength }}
          />
        </svg>

        <div className="absolute inset-x-0 flex items-center justify-center px-4">
          <div className="inline-flex items-center gap-2 rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)]/95 px-3 py-1">
            <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-[var(--color-accent)] uppercase">
              <ScrambleBadgeText text={current.code} trigger="hover" />
            </span>
            <span className="hidden text-[var(--color-border-strong)] sm:inline">|</span>
            <span className="hidden font-mono text-[10px] font-medium text-[var(--color-ink-secondary)] sm:inline">
              {lang === 'vi' ? current.labelVi : current.labelEn}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface SpotlightTiltCardProps {
  children: ReactNode;
  className?: string;
  backplateClassName?: string;
  maxTilt?: number;
}

/**
 * SpotlightTiltCard
 * Subtle architectural 2.5D pointer-reactive card wrapper with reduced-motion fallback.
 */
export function SpotlightTiltCard({
  children,
  className = '',
  backplateClassName = '',
  maxTilt = 2.2,
}: SpotlightTiltCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 26, mass: 0.35 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 26, mass: 0.35 });

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const relX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    node.style.setProperty('--spot-x', `${(relX * 100).toFixed(1)}%`);
    node.style.setProperty('--spot-y', `${(relY * 100).toFixed(1)}%`);

    if (!shouldReduceMotion) {
      rawRotateX.set((0.5 - relY) * maxTilt * 2);
      rawRotateY.set((relX - 0.5) * maxTilt * 2);
    }
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <div
      className="group/tilt relative [perspective:1100px]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-lg border border-dashed border-[var(--color-accent)]/20 bg-transparent transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/tilt:translate-x-1.5 group-hover/tilt:translate-y-1.5 motion-reduce:transition-none motion-reduce:group-hover/tilt:translate-x-1 motion-reduce:group-hover/tilt:translate-y-1 ${backplateClassName}`}
      />
      <motion.div
        ref={cardRef}
        style={
          shouldReduceMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
        }
        className={`ximi-spotlight-card relative rounded-lg ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

const MARQUEE_ROW_A = [
  {
    code: 'SLA',
    en: '29 Linux VMs · 99.9% Production SLA',
    vi: '29 Máy chủ Linux · Cam kết 99.9% SLA',
  },
  {
    code: 'HA',
    en: 'Keepalived VRRP · <2s Automatic Failover',
    vi: 'Keepalived VRRP · Chuyển mạch tự động <2s',
  },
  {
    code: 'OWN',
    en: 'End-to-End GitHub Source Ownership',
    vi: 'Bàn giao mã nguồn GitHub & tài liệu',
  },
  {
    code: 'PAY',
    en: 'VietQR & SePay Webhook Automation',
    vi: 'Tích hợp VietQR & SePay Webhook tự động',
  },
  {
    code: 'EDU',
    en: 'FPT Polytechnic GPA 8.0 → UIT VNU-HCM',
    vi: 'FPT Polytechnic GPA 8.0 → UIT ĐHQG-HCM',
  },
  {
    code: 'AI',
    en: 'Gemini AI Integration & Incident RCA (-95%)',
    vi: 'Tích hợp Gemini AI & Truy vết sự cố (-95%)',
  },
] as const;

const MARQUEE_ROW_B = [
  {
    code: 'STACK',
    en: 'React 19 · Next.js 16 · Spring Boot 4 · Laravel 12',
    vi: 'React 19 · Next.js 16 · Spring Boot 4 · Laravel 12',
  },
  {
    code: 'CI/CD',
    en: 'Docker · GitHub Actions · GitLab CI · Ansible',
    vi: 'Docker · GitHub Actions · GitLab CI · Ansible',
  },
  {
    code: 'DATA',
    en: 'PostgreSQL · MySQL · Redis · Elasticsearch',
    vi: 'PostgreSQL · MySQL · Redis · Elasticsearch',
  },
  {
    code: 'SPEED',
    en: 'Core Web Vitals & 90+ PageSpeed Builds',
    vi: 'Tối ưu tốc độ tải & đạt 90+ điểm PageSpeed',
  },
  {
    code: 'EXP',
    en: 'ALI CORP 05/2026 – 10/2026 · Production Ops',
    vi: 'ALI CORP 05/2026 – 10/2026 · Vận hành Production',
  },
] as const;

export interface XimiTechMarqueeRibbonProps {
  className?: string;
}

/**
 * XimiTechMarqueeRibbon
 * Accessible dual-track horizontal ticker with WCAG 2.2.2 Pause / Resume control.
 */
export function XimiTechMarqueeRibbon({
  className = '',
}: XimiTechMarqueeRibbonProps) {
  const { lang } = usePreferences();
  const shouldReduceMotion = useReducedMotion();
  const [isPaused, setIsPaused] = useState(false);

  return (
    <div
      data-marquee-paused={isPaused || shouldReduceMotion ? 'true' : 'false'}
      className={`no-print relative overflow-hidden rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)]/92 py-3 ${className}`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.16em] text-[var(--color-accent)] uppercase">
          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
          <span>
            {lang === 'vi'
              ? 'NĂNG LỰC KỸ THUẬT & CAM KẾT SẢN PHẨM'
              : 'ENGINEERING CAPABILITIES & DELIVERY STANDARDS'}
          </span>
        </div>

        {!shouldReduceMotion && (
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-ink-secondary)] transition-colors duration-200 hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            {isPaused ? (
              <>
                <Play className="size-3 shrink-0" aria-hidden="true" />
                <span>{lang === 'vi' ? 'Tiếp tục' : 'Resume'}</span>
              </>
            ) : (
              <>
                <Pause className="size-3 shrink-0" aria-hidden="true" />
                <span>{lang === 'vi' ? 'Tạm dừng' : 'Pause'}</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="ximi-marquee-viewport overflow-hidden">
        <div className="ximi-marquee-track gap-2.5 py-1">
          {[0, 1].map((dupIndex) => (
            <div
              key={dupIndex}
              aria-hidden={dupIndex === 1 ? true : undefined}
              className="flex shrink-0 items-center gap-2.5 px-1"
            >
              {MARQUEE_ROW_A.map((item) => (
                <span
                  key={`${dupIndex}-${item.code}`}
                  className="inline-flex items-center gap-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--color-ink)]"
                >
                  <span className="font-mono text-[10px] font-bold text-[var(--color-accent)]">
                    {item.code}
                  </span>
                  <span>{lang === 'vi' ? item.vi : item.en}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="ximi-marquee-viewport mt-1 overflow-hidden">
        <div className="ximi-marquee-reverse gap-2.5 py-1">
          {[0, 1].map((dupIndex) => (
            <div
              key={dupIndex}
              aria-hidden={dupIndex === 1 ? true : undefined}
              className="flex shrink-0 items-center gap-2.5 px-1"
            >
              {MARQUEE_ROW_B.map((item) => (
                <span
                  key={`${dupIndex}-${item.code}`}
                  className="inline-flex items-center gap-2 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)]/85 px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--color-ink-secondary)]"
                >
                  <span className="font-mono text-[10px] font-bold text-[var(--color-accent)]">
                    {item.code}
                  </span>
                  <span>{lang === 'vi' ? item.vi : item.en}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
