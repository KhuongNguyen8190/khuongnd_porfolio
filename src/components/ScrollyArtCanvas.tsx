import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { usePreferences } from '../context/PreferencesContext';

export interface ScrollyArtCanvasProps {
  activeSection?: string;
  className?: string;
}

interface ChapterBackdropProfile {
  code: string;
  altitude: string;
  telemetryEn: string;
  telemetryVi: string;
  orbPrimaryPos: string;
  orbSecondaryPos: string;
}

const CHAPTER_PROFILES: Record<string, ChapterBackdropProfile> = {
  prologue: {
    code: 'CH.00 // COMMAND DECK',
    altitude: 'ALT // 0000m · HA-CORE',
    telemetryEn: '29+ LINUX VMs · 99.9% SLA · FULL-STACK',
    telemetryVi: '29+ MÁY CHỦ LINUX · 99.9% SLA · FULL-STACK',
    orbPrimaryPos: 'translate3d(-6%, -4%, 0) scale(1)',
    orbSecondaryPos: 'translate3d(6%, -2%, 0) scale(1)',
  },
  origin: {
    code: 'CH.01 // ORIGIN BLUEPRINT',
    altitude: 'ALT // 0640m · ACADEMIC',
    telemetryEn: 'FPT POLYTECHNIC (8.0) → UIT VNU-HCM',
    telemetryVi: 'FPT POLYTECHNIC (8.0) → UIT ĐHQG-HCM',
    orbPrimaryPos: 'translate3d(8%, 6%, 0) scale(1.05)',
    orbSecondaryPos: 'translate3d(-8%, 4%, 0) scale(0.96)',
  },
  battleground: {
    code: 'CH.03 // 29-VM LINUX HA',
    altitude: 'ALT // 1480m · HA CLUSTER',
    telemetryEn: '29 LINUX VMS · 99.9% SLA · HA & AIOPS',
    telemetryVi: '29 MÁY CHỦ LINUX · SLA 99.9% · HA & AIOPS',
    orbPrimaryPos: 'translate3d(-10%, 12%, 0) scale(1.08)',
    orbSecondaryPos: 'translate3d(10%, -6%, 0) scale(1.04)',
  },
  projects: {
    code: 'CH.03 // LIVE ARSENAL',
    altitude: 'ALT // 2120m · PRODUCTION',
    telemetryEn: '4 LIVE VERCEL APPS · 7 GITHUB REPOS',
    telemetryVi: '4 DỰ ÁN LIVE DEMO · 7 KHO MÃ NGUỒN',
    orbPrimaryPos: 'translate3d(12%, -8%, 0) scale(1.03)',
    orbSecondaryPos: 'translate3d(-10%, 10%, 0) scale(1.06)',
  },
  skills: {
    code: 'CH.04 // CAPABILITY MATRIX',
    altitude: 'ALT // 2640m · DUAL-TRACK',
    telemetryEn: 'DEVOPS & FULL-STACK // SERVICE OPS',
    telemetryVi: 'DEVOPS & FULL-STACK // VẬN HÀNH & CSKH',
    orbPrimaryPos: 'translate3d(-4%, 14%, 0) scale(1.04)',
    orbSecondaryPos: 'translate3d(8%, 8%, 0) scale(0.98)',
  },
  contact: {
    code: 'CH.05 // DIRECT HANDSHAKE',
    altitude: 'ALT // 2900m · TERMINAL',
    telemetryEn: 'HO CHI MINH CITY · READY FOR DEPLOYMENT',
    telemetryVi: 'TP. HỒ CHÍ MINH · SẴN SÀNG HỢP TÁC',
    orbPrimaryPos: 'translate3d(0%, 18%, 0) scale(1.06)',
    orbSecondaryPos: 'translate3d(0%, -10%, 0) scale(1.02)',
  },
};

/**
 * ScrollyArtCanvas
 * Fixed, pointer-events-none multi-plane 2D tech backdrop across the viewport:
 * - Plane 0: Architectural blueprint grid & chapter-reactive ambient aurora gradients
 * - Plane 1: Midground scroll-driven 2D vector isometric server silhouettes & circuit bus lines
 * - Plane 2: Foreground scroll-driven 2D telemetry coordinates, floating vector nodes & depth altitude gauge
 */
export function ScrollyArtCanvas({
  activeSection = 'prologue',
  className = '',
}: ScrollyArtCanvasProps) {
  const { lang } = usePreferences();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 28,
    mass: 0.4,
  });

  // Differential parallax speeds for Plane 1 (midground) and Plane 2 (foreground)
  const yPlane1 = useTransform(
    smoothScroll,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, -135]
  );
  const yPlane2 = useTransform(
    smoothScroll,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, -240]
  );
  const radarRotate = useTransform(
    smoothScroll,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, 72]
  );
  const altitudeGaugeScale = useTransform(smoothScroll, [0, 1], [0.06, 1]);

  const profile = CHAPTER_PROFILES[activeSection] ?? CHAPTER_PROFILES.prologue;

  return (
    <div
      aria-hidden="true"
      className={`no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      {/* PLANE 0: Chapter-Reactive Ambient Aurora & Architectural Blueprint Wash */}
      <div className="absolute inset-0">
        <div
          className="absolute -top-28 -left-24 h-[30rem] w-[30rem] rounded-full opacity-55 blur-3xl transition-transform duration-1000 ease-out"
          style={{
            transform: shouldReduceMotion ? 'none' : profile.orbPrimaryPos,
            background:
              'radial-gradient(circle, color-mix(in oklab, var(--color-accent) 12%, transparent) 0%, transparent 72%)',
          }}
        />
        <div
          className="absolute top-1/4 -right-28 h-[28rem] w-[28rem] rounded-full opacity-50 blur-3xl transition-transform duration-1000 ease-out"
          style={{
            transform: shouldReduceMotion ? 'none' : profile.orbSecondaryPos,
            background:
              'radial-gradient(circle, color-mix(in oklab, var(--color-accent-secondary) 11%, transparent) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* PLANE 1: Scroll-Driven Midground 2D Vector Tech Architecture (Isometric Racks & Circuit Buses) */}
      <motion.div
        style={{ y: yPlane1 }}
        className="absolute inset-x-0 -top-16 -bottom-44 opacity-[0.22]"
      >
        <svg
          viewBox="0 0 1440 1200"
          className="h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Left Margin Vertical Circuit Bus & Isometric Server Silhouette */}
          <g stroke="var(--color-accent)" strokeWidth="1.2">
            <path d="M 44 60 V 340 L 76 372 V 760 L 44 792 V 1140" strokeDasharray="6 8" />
            <path d="M 64 140 H 118 L 138 160" strokeOpacity="0.6" />
            <path d="M 76 520 H 134 L 154 540" strokeOpacity="0.6" />
            <circle cx="44" cy="340" r="3.5" fill="var(--color-accent)" />
            <circle cx="76" cy="520" r="3.5" fill="var(--color-accent)" />
            <circle cx="44" cy="792" r="3.5" fill="var(--color-accent)" />

            {/* 2D Isometric Server Node Block (Top Left Margin) */}
            <g transform="translate(28, 178)">
              <polygon
                points="46,0 92,22 46,44 0,22"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent)"
                strokeWidth="1.2"
              />
              <polygon
                points="0,22 46,44 46,82 0,60"
                fill="var(--color-surface)"
                stroke="var(--color-border-strong)"
                strokeWidth="1.2"
              />
              <polygon
                points="46,44 92,22 92,60 46,82"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent)"
                strokeWidth="1.2"
              />
              <circle cx="16" cy="42" r="2.2" fill="var(--color-accent)" />
              <circle cx="26" cy="47" r="2.2" fill="var(--color-accent-secondary)" />
            </g>

            {/* 2D Isometric Database/HA Block (Lower Left Margin) */}
            <g transform="translate(32, 620)">
              <polygon
                points="42,0 84,20 42,40 0,20"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent-secondary)"
                strokeWidth="1.2"
              />
              <polygon
                points="0,20 42,40 42,74 0,54"
                fill="var(--color-surface)"
                stroke="var(--color-border-strong)"
                strokeWidth="1.2"
              />
              <polygon
                points="42,40 84,20 84,54 42,74"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent-secondary)"
                strokeWidth="1.2"
              />
            </g>
          </g>

          {/* Right Margin Vertical Circuit Bus & Radar Telemetry Rings */}
          <g stroke="var(--color-accent-secondary)" strokeWidth="1.2">
            <path
              d="M 1396 80 V 410 L 1364 442 V 820 L 1396 852 V 1150"
              strokeDasharray="6 8"
            />
            <circle cx="1396" cy="410" r="3.5" fill="var(--color-accent-secondary)" />
            <circle cx="1364" cy="640" r="3.5" fill="var(--color-accent-secondary)" />
            <circle cx="1396" cy="852" r="3.5" fill="var(--color-accent-secondary)" />

            {/* Isometric Shield / Node Stack (Right Margin) */}
            <g transform="translate(1316, 468)">
              <polygon
                points="44,0 88,21 44,42 0,21"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent-secondary)"
                strokeWidth="1.2"
              />
              <polygon
                points="0,21 44,42 44,78 0,57"
                fill="var(--color-surface)"
                stroke="var(--color-border-strong)"
                strokeWidth="1.2"
              />
              <polygon
                points="44,42 88,21 88,57 44,78"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-accent-secondary)"
                strokeWidth="1.2"
              />
            </g>
          </g>
        </svg>

        {/* Scroll-Rotated 2D Radar Compass Ring in Upper Right Backdrop */}
        <motion.div
          style={{ rotate: radarRotate }}
          className="absolute top-28 right-10 hidden h-56 w-56 lg:block"
        >
          <svg viewBox="0 0 220 220" className="h-full w-full" fill="none">
            <circle
              cx="110"
              cy="110"
              r="96"
              stroke="var(--color-accent)"
              strokeOpacity="0.32"
              strokeDasharray="4 8"
              strokeWidth="1.2"
            />
            <circle
              cx="110"
              cy="110"
              r="68"
              stroke="var(--color-accent-secondary)"
              strokeOpacity="0.28"
              strokeDasharray="12 6"
              strokeWidth="1.2"
            />
            <line
              x1="110"
              y1="6"
              x2="110"
              y2="34"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
            />
            <line
              x1="110"
              y1="186"
              x2="110"
              y2="214"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
            />
            <line
              x1="6"
              y1="110"
              x2="34"
              y2="110"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
            />
            <line
              x1="186"
              y1="110"
              x2="214"
              y2="110"
              stroke="var(--color-accent)"
              strokeOpacity="0.4"
            />
          </svg>
        </motion.div>
      </motion.div>

      {/* PLANE 2: Faster Foreground Micro-Telemetry Nodes & Left Depth Altitude Gauge */}
      <motion.div
        style={{ y: yPlane2 }}
        className="absolute inset-x-0 top-0 -bottom-64 opacity-[0.3]"
      >
        {/* Floating Registration Crosshairs along Outer Margins */}
        <div className="absolute top-[22%] left-6 hidden font-mono text-[9px] tracking-[0.2em] text-[var(--color-ink-muted)] 2xl:block">
          + SYS.PLANE.02 // HA CLUSTER
        </div>
        <div className="absolute top-[54%] left-6 hidden font-mono text-[9px] tracking-[0.2em] text-[var(--color-ink-muted)] 2xl:block">
          + HA.VRRP.FAILOVER // &lt;2.0s
        </div>
        <div className="absolute top-[78%] left-6 hidden font-mono text-[9px] tracking-[0.2em] text-[var(--color-ink-muted)] 2xl:block">
          + AIOPS.COPILOT // 30m → &lt;1m
        </div>
      </motion.div>

      {/* Fixed Viewport Left-Edge Scrolly Depth Altitude Telemetry HUD (Desktop XL+) */}
      <div className="fixed bottom-6 left-5 hidden flex-col gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-3 py-2 backdrop-blur-md 2xl:flex">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[9.5px] font-bold tracking-[0.14em] text-[var(--color-accent)]">
            {profile.code}
          </span>
          <span className="font-mono text-[9px] text-[var(--color-ink-muted)]">
            {profile.altitude}
          </span>
        </div>

        {/* Scroll Depth Progress Micro-Bar */}
        <div className="h-1 w-44 overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
          <motion.div
            style={{ scaleX: altitudeGaugeScale }}
            className="h-full w-full origin-left bg-[var(--color-accent)]"
          />
        </div>

        <span className="font-mono text-[8.5px] font-medium text-[var(--color-ink-secondary)]">
          {lang === 'vi' ? profile.telemetryVi : profile.telemetryEn}
        </span>
      </div>
    </div>
  );
}

export default ScrollyArtCanvas;
