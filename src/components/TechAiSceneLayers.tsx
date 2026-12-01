import { motion, useTransform, type MotionValue } from 'motion/react';
import { useId, type CSSProperties } from 'react';

export type TechAiSceneVariant =
  | 'daylight'
  | 'gallery'
  | 'observatory'
  | 'courtyard'
  | 'alabaster';

export interface TechAiSceneLayersProps {
  variant: TechAiSceneVariant;
  scrollProgress: MotionValue<number>;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reducedMotion: boolean;
}

type CssVarStyle = CSSProperties & Record<`--${string}`, string>;

function cssVars(vars: Record<`--${string}`, string>): CssVarStyle {
  return vars as CssVarStyle;
}

interface MotionPlaneMetrics {
  yBack: MotionValue<number>;
  scaleBack: MotionValue<number>;
  pxBack: MotionValue<number>;
  pyBack: MotionValue<number>;
  xMid: MotionValue<number>;
  yMid: MotionValue<number>;
  pxMid: MotionValue<number>;
  pyMid: MotionValue<number>;
  xFore: MotionValue<number>;
  yFore: MotionValue<number>;
  pxFore: MotionValue<number>;
  pyFore: MotionValue<number>;
  diagRightX: MotionValue<number>;
  diagRightY: MotionValue<number>;
  diagLeftX: MotionValue<number>;
  diagLeftY: MotionValue<number>;
  chipSlideLeft: MotionValue<number>;
  chipSlideRight: MotionValue<number>;
  planeY1: MotionValue<number>;
  planeY2: MotionValue<number>;
  planeY3: MotionValue<number>;
  crestY: MotionValue<number>;
  crestX: MotionValue<number>;
}

/**
 * Shared 2D AI Companion Bot / Drone SVG Entity
 * Multi-part cyber vector illustration with visor optics, wing fins & hovering thruster glow.
 */
function AiBotDroneSprite({
  idPrefix,
  primary = '#14B8A6',
  secondary = '#38BDF8',
  accent = '#A78BFA',
  badge = 'AI COPILOT',
  darkSurface = false,
  reducedMotion = false,
}: {
  idPrefix: string;
  primary?: string;
  secondary?: string;
  accent?: string;
  badge?: string;
  darkSurface?: boolean;
  reducedMotion?: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <div
      className={`relative select-none ${anim('ai-figure8-drift')}`}
      style={cssVars({ '--fig-x': '16px', '--fig-y': '-14px', '--fig-rot': '3deg', '--ai-duration': '9.5s' })}
    >
      <svg viewBox="0 0 180 175" fill="none" className="h-auto w-full drop-shadow-[0_12px_20px_rgba(15,23,42,0.22)]">
        <defs>
          <linearGradient id={`${idPrefix}-bot-shell`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={darkSurface ? '#1E293B' : '#FFFFFF'} stopOpacity="0.96" />
            <stop offset="100%" stopColor={darkSurface ? '#0F172A' : '#E0F2FE'} stopOpacity="0.9" />
          </linearGradient>
          <radialGradient id={`${idPrefix}-bot-jet`} cx="50%" cy="20%" r="75%">
            <stop offset="0%" stopColor={secondary} stopOpacity="0.75" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Thruster Glow Cone */}
        <ellipse cx="90" cy="146" rx="28" ry="18" fill={`url(#${idPrefix}-bot-jet)`} className={anim('ai-hud-pulse')} />

        {/* Telemetry Halo Ring behind Bot */}
        <circle
          cx="90"
          cy="82"
          r="66"
          stroke={primary}
          strokeOpacity="0.32"
          strokeWidth="1.2"
          strokeDasharray="6 6"
        />

        {/* Top AI Antenna & Pulsing Beacon */}
        <line x1="90" y1="34" x2="90" y2="14" stroke={primary} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="90" cy="12" r="5" fill={accent} className={anim('ai-hud-pulse')} />

        {/* Hovering Side Sensor Wings */}
        <path
          d="M 28 76 C 14 70, 12 96, 28 100 L 42 94 V 80 Z"
          fill={primary}
          fillOpacity="0.28"
          stroke={primary}
          strokeWidth="1.5"
        />
        <path
          d="M 152 76 C 166 70, 168 96, 152 100 L 138 94 V 80 Z"
          fill={secondary}
          fillOpacity="0.28"
          stroke={secondary}
          strokeWidth="1.5"
        />

        {/* Bot Curved Chasis */}
        <rect
          x="42"
          y="36"
          width="96"
          height="78"
          rx="32"
          fill={`url(#${idPrefix}-bot-shell)`}
          stroke={primary}
          strokeWidth="2"
        />

        {/* Dark Glass Visor Screen */}
        <rect x="54" y="54" width="72" height="36" rx="16" fill="#091326" stroke={secondary} strokeOpacity="0.7" strokeWidth="1.4" />

        {/* Twin Expressive AI Optics */}
        <g className={anim('ai-hud-pulse')}>
          <circle cx="76" cy="72" r="6" fill={secondary} />
          <circle cx="104" cy="72" r="6" fill={primary} />
          <circle cx="74" cy="70" r="2" fill="#FFFFFF" />
          <circle cx="102" cy="70" r="2" fill="#FFFFFF" />
        </g>
        <path d="M 83 80 Q 90 85 97 80" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" />

        {/* Lower Thruster Collar */}
        <path
          d="M 66 114 H 114 L 106 130 H 74 Z"
          fill={darkSurface ? '#0F172A' : '#CBD5E1'}
          stroke={primary}
          strokeWidth="1.5"
        />
        <rect x="78" y="130" width="24" height="5" rx="2.5" fill={secondary} />
      </svg>

      {badge ? (
        <div className="mt-0.5 flex justify-center">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wider backdrop-blur-sm ${darkSurface
                ? 'border-cyan-300/35 bg-[#09152A]/68 text-cyan-100'
                : 'border-teal-800/25 bg-white/62 text-[#0B1324]'
              }`}
          >
            {badge}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Floating 2D Holographic Code / Telemetry Terminal Entity with vertical scan sweep & sibling stagger bars.
 */
function HoloCodeWindowSprite({
  title = 'AI_AGENT // TS',
  accent = '#2DD4BF',
  secondary = '#38BDF8',
  darkSurface = true,
  reducedMotion = false,
}: {
  title?: string;
  accent?: string;
  secondary?: string;
  darkSurface?: boolean;
  reducedMotion?: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border px-3 py-2.5 backdrop-blur-sm ${darkSurface
          ? 'border-cyan-300/32 bg-[#081326]/66 text-slate-100'
          : 'border-slate-900/18 bg-white/58 text-[#0F172A]'
        } ${anim('ai-tilt-sway')}`}
      style={cssVars({ '--sway-deg': '2.4deg', '--ai-duration': '10.5s' })}
    >
      {/* Scanning Laser Line */}
      {!reducedMotion ? (
        <div
          className="ai-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-5"
          style={{
            background: `linear-gradient(180deg, transparent, ${accent}38, transparent)`,
            ...cssVars({ '--ai-duration': '3.6s' }),
          }}
        />
      ) : null}

      <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[9px] font-bold tracking-wider">
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-rose-400" />
          <span className="size-1.5 rounded-full bg-amber-400" />
          <span className="size-1.5 rounded-full bg-emerald-400" />
        </span>
        <span style={{ color: darkSurface ? '#A5F3FC' : '#0F766E' }}>{title}</span>
      </div>

      <div className="space-y-1.5">
        <div className={`h-1.5 w-4/5 rounded-full ${anim('ai-stagger-node')}`} style={{ backgroundColor: accent }} />
        <div className={`h-1.5 w-full rounded-full ${anim('ai-stagger-node')}`} style={{ backgroundColor: secondary, opacity: 0.72 }} />
        <div className={`h-1.5 w-3/5 rounded-full ${anim('ai-stagger-node')}`} style={{ backgroundColor: accent, opacity: 0.65 }} />
        <div className={`h-1.5 w-11/12 rounded-full ${anim('ai-stagger-node')}`} style={{ backgroundColor: secondary, opacity: 0.85 }} />
      </div>
    </div>
  );
}

/**
 * Detailed 2D Tensor / GPU Neural Microchip Sprite with pulsing core & scanning trace.
 */
function NeuralChipProcessorSprite({
  idPrefix,
  primary = '#14B8A6',
  secondary = '#38BDF8',
  label = 'TENSOR NPU',
  darkSurface = true,
  reducedMotion = false,
}: {
  idPrefix: string;
  primary?: string;
  secondary?: string;
  label?: string;
  darkSurface?: boolean;
  reducedMotion?: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <div
      className={`relative select-none ${anim('ai-float-slow')}`}
      style={cssVars({ '--float-x': '-7px', '--float-y': '-12px', '--float-rot': '2.2deg', '--ai-duration': '8.6s' })}
    >
      <svg viewBox="0 0 160 160" fill="none" className="h-auto w-full">
        <defs>
          <linearGradient id={`${idPrefix}-chip-core`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} stopOpacity="0.45" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Microchip I/O Pins */}
        <g stroke={primary} strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.72">
          <path d="M52 24 V10 M70 24 V10 M90 24 V10 M108 24 V10" />
          <path d="M52 150 V136 M70 150 V136 M90 150 V136 M108 150 V136" />
          <path d="M24 52 H10 M24 70 H10 M24 90 H10 M24 108 H10" />
          <path d="M150 52 H136 M150 70 H136 M150 90 H136 M150 108 H136" />
        </g>

        {/* Substrate Frame */}
        <rect
          x="26"
          y="26"
          width="108"
          height="108"
          rx="16"
          fill={darkSurface ? '#091428' : '#F8FAFC'}
          fillOpacity="0.82"
          stroke={primary}
          strokeWidth="1.8"
        />
        <rect x="42" y="42" width="76" height="76" rx="10" fill={`url(#${idPrefix}-chip-core)`} stroke={secondary} strokeWidth="1.4" />

        {/* Pulsing Neural Crystal Die */}
        <polygon points="80,52 104,80 80,108 56,80" fill={primary} fillOpacity="0.32" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" className={anim('ai-hud-pulse')} />
        <circle cx="80" cy="80" r="6" fill={secondary} />
      </svg>
      <div className="mt-0.5 flex justify-center">
        <span
          className={`rounded-full border px-2 py-0.5 font-mono text-[8.5px] font-bold tracking-wider backdrop-blur-xs ${darkSurface
              ? 'border-indigo-300/35 bg-[#091428]/65 text-indigo-100'
              : 'border-slate-900/18 bg-white/60 text-[#0F172A]'
            }`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

/**
 * 2D Server Monolith Cluster Sprite with sequentially blinking telemetry LEDs.
 */
function ServerMonolithRackSprite({
  primary = '#0F766E',
  secondary = '#38BDF8',
  darkSurface = false,
  reducedMotion = false,
}: {
  primary?: string;
  secondary?: string;
  darkSurface?: boolean;
  reducedMotion?: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 backdrop-blur-xs ${darkSurface
          ? 'border-teal-400/30 bg-[#081224]/65'
          : 'border-slate-900/15 bg-white/52'
        } ${anim('ai-float-slow')}`}
      style={cssVars({ '--float-x': '-5px', '--float-y': '-10px', '--ai-duration': '9.2s' })}
    >
      <div className="mb-1.5 flex items-center justify-between font-mono text-[8.5px] font-bold tracking-wider">
        <span style={{ color: darkSurface ? '#5EEAD4' : '#0F766E' }}>NODES 01..29</span>
        <span className="size-1.5 rounded-full bg-emerald-400" />
      </div>
      <div className="space-y-1.5">
        {[primary, secondary, primary, secondary].map((barColor, idx) => (
          <div
            key={idx}
            className="flex items-center gap-1.5 rounded border border-slate-500/20 bg-slate-950/20 px-2 py-1"
          >
            <span
              className={`size-1.5 rounded-full ${anim('ai-stagger-node')}`}
              style={{ backgroundColor: idx % 2 === 0 ? '#10B981' : '#38BDF8' }}
            />
            <span
              className="h-1 flex-1 rounded-full opacity-75"
              style={{ backgroundColor: barColor }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Shared GPU-compositor 3-depth-plane wrapper (`back` -> `mid` -> `fore`).
 * Outer motion.div handles scroll-driven translation/scale; inner motion.div
 * handles spring-damped pointer parallax so transforms compose cleanly.
 */
function DepthPlane({
  testId,
  scrollX,
  scrollY,
  scrollScale,
  pointerX,
  pointerY,
  reducedMotion,
  className = '',
  children,
}: {
  testId: string;
  scrollX?: MotionValue<number>;
  scrollY: MotionValue<number>;
  scrollScale?: MotionValue<number>;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reducedMotion: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      data-testid={testId}
      data-tech-ai-animated={reducedMotion ? 'false' : 'true'}
      style={
        reducedMotion
          ? undefined
          : {
            x: scrollX,
            y: scrollY,
            scale: scrollScale,
          }
      }
      className={`pointer-events-none absolute inset-0 will-change-transform ${className}`}
    >
      <motion.div
        style={reducedMotion ? undefined : { x: pointerX, y: pointerY }}
        className="relative h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/**
 * Ch1 Hero — Cloud Cluster & AI Ops Sky ('daylight')
 * - Back: Drifting layered 2D cloud bands + sky aurora wash
 * - Mid: Orbiting HA optical rings (99.9% SLA) + fiber-optic packet traces
 * - Fore: Diagonal scroll-traveling 2D isometric AI Core & Linux Server prisms
 */
function DaylightCloudAiLayers({
  uid,
  m,
  reducedMotion,
}: {
  uid: string;
  m: MotionPlaneMetrics;
  reducedMotion: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <>
      {/* BACK PLANE: Drifting 2D Cloud Bands & Sky Aurora */}
      <DepthPlane
        testId="tech-ai-layer-daylight-back"
        scrollY={m.yBack}
        scrollScale={m.scaleBack}
        pointerX={m.pxBack}
        pointerY={m.pyBack}
        reducedMotion={reducedMotion}
      >
        <div
          className={`absolute -top-8 left-[-8%] h-[58%] w-[116%] ${anim('ai-aurora-shift')}`}
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 72% 24%, rgba(56, 189, 248, 0.24), rgba(20, 184, 166, 0.12) 48%, transparent 78%)',
            ...cssVars({ '--ai-duration': '16s' }),
          }}
        />

        {/* Upper Drifting 2D Cloud Ribbon */}
        <div
          className={`absolute top-[4%] left-[-6%] w-[112%] opacity-60 ${anim('ai-cloud-drift')}`}
          style={cssVars({ '--drift-x': '36px', '--drift-y': '-6px', '--ai-duration': '20s' })}
        >
          <svg viewBox="0 0 1440 260" fill="none" className="h-auto w-full">
            <defs>
              <linearGradient id={`${uid}-cloud-top`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0.35" />
              </linearGradient>
            </defs>
            <path
              d="M-20 175 C90 128, 210 132, 290 165 C360 105, 495 92, 595 142 C680 112, 795 125, 860 160 C950 96, 1110 82, 1225 138 C1310 108, 1390 120, 1470 155 L1470 225 L-20 225 Z"
              fill={`url(#${uid}-cloud-top)`}
            />
            <path
              d="M40 170 C180 140, 320 152, 460 172 M840 150 C985 112, 1140 118, 1290 148"
              stroke="#FFFFFF"
              strokeOpacity="0.8"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Lower Horizon Cloud Band */}
        <div
          className={`absolute top-[33%] left-[-5%] w-[110%] opacity-48 ${anim('ai-cloud-drift')}`}
          style={cssVars({
            '--drift-x': '-28px',
            '--drift-y': '5px',
            '--ai-duration': '25s',
            '--ai-delay': '-6s',
          })}
        >
          <svg viewBox="0 0 1440 200" fill="none" className="h-auto w-full">
            <path
              d="M-30 140 C130 92, 270 104, 385 134 C495 84, 650 86, 760 130 C890 95, 1020 106, 1135 136 C1260 98, 1365 104, 1470 132 L1470 190 L-30 190 Z"
              fill="#FFFFFF"
              fillOpacity="0.45"
            />
          </svg>
        </div>
      </DepthPlane>

      {/* MID PLANE: Orbiting VRRP Optical Rings + Fiber-Optic Data Packets */}
      <DepthPlane
        testId="tech-ai-layer-daylight-mid"
        scrollX={m.xMid}
        scrollY={m.yMid}
        pointerX={m.pxMid}
        pointerY={m.pyMid}
        reducedMotion={reducedMotion}
      >
        {/* HA Cluster Optical Ring Assembly (Top-Right Sky Pocket) */}
        <div className="absolute top-[7%] right-[3%] h-[clamp(180px,23vw,320px)] w-[clamp(180px,23vw,320px)] sm:right-[5%]">
          <div
            className={`absolute inset-0 ${anim('ai-orbit-spin')}`}
            style={cssVars({ '--ai-duration': '34s' })}
          >
            <svg viewBox="0 0 280 280" fill="none" className="h-full w-full">
              <circle
                cx="140"
                cy="140"
                r="128"
                stroke="#0F766E"
                strokeOpacity="0.45"
                strokeWidth="1.4"
                strokeDasharray="10 8"
              />
              <circle cx="140" cy="12" r="4" fill="#0F766E" />
              <circle cx="268" cy="140" r="3.5" fill="#2563EB" />
              <path
                d="M 140 22 A 118 118 0 0 1 258 140"
                stroke="#38BDF8"
                strokeOpacity="0.7"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div
            className={`absolute inset-[14%] ${anim('ai-orbit-counter')}`}
            style={cssVars({ '--ai-duration': '24s' })}
          >
            <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
              <circle
                cx="100"
                cy="100"
                r="88"
                stroke="#2563EB"
                strokeOpacity="0.46"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
              <path
                d="M 100 12 A 88 88 0 0 0 24 144"
                stroke="#0F766E"
                strokeOpacity="0.65"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="24" cy="144" r="3.5" fill="#14B8A6" />
            </svg>
          </div>

          {/* Center VRRP Optical Core */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={`flex flex-col items-center rounded-full border border-white/75 bg-white/48 px-3 py-1.5 text-center backdrop-blur-sm ${anim('ai-pulse-glow')}`}
              style={cssVars({ '--pulse-min': '0.86', '--pulse-max': '1', '--ai-duration': '4.6s' })}
            >
              <span className="font-mono text-[9px] font-extrabold tracking-[0.14em] text-[#0F766E] uppercase">
                HA CLUSTER
              </span>
              <span className="font-mono text-[10px] font-bold text-[#0F172A]">
                99.9% SLA
              </span>
            </div>
          </div>
        </div>

        {/* Fiber-Optic Conduit Lines + Animated Data Packets */}
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <path
            d="M 60 540 L 520 430 L 960 320 L 1380 215"
            stroke="#0F766E"
            strokeOpacity="0.28"
            strokeWidth="1.6"
            strokeDasharray="6 6"
          />
          <path
            d="M 90 595 L 550 485 L 990 375 L 1400 270"
            stroke="#2563EB"
            strokeOpacity="0.25"
            strokeWidth="1.4"
          />
        </svg>

        {/* GPU translate3d Fiber-Optic Packet Nodes */}
        <div
          className={`absolute top-[57%] left-[6%] h-2.5 w-8 rounded-full bg-gradient-to-r from-cyan-300/20 via-teal-400 to-cyan-200 shadow-[0_0_12px_rgba(20,184,166,0.75)] ${anim('ai-packet-flow')}`}
          style={{
            transform: 'rotate(-13.5deg)',
            ...cssVars({
              '--packet-dx': '460px',
              '--packet-dy': '-110px',
              '--ai-duration': '4.4s',
            }),
          }}
        />
        <div
          className={`absolute top-[41%] left-[44%] h-2 w-7 rounded-full bg-gradient-to-r from-blue-300/20 via-sky-400 to-white shadow-[0_0_12px_rgba(56,189,248,0.85)] ${anim('ai-packet-flow')}`}
          style={{
            transform: 'rotate(-13.5deg)',
            ...cssVars({
              '--packet-dx': '420px',
              '--packet-dy': '-102px',
              '--ai-duration': '3.8s',
              '--ai-delay': '-1.8s',
            }),
          }}
        />
      </DepthPlane>

      {/* FORE PLANE: Diagonally Scrolling Isometric AI Core & Linux Server Prisms */}
      <DepthPlane
        testId="tech-ai-layer-daylight-fore"
        scrollX={m.xFore}
        scrollY={m.yFore}
        pointerX={m.pxFore}
        pointerY={m.pyFore}
        reducedMotion={reducedMotion}
      >
        {/* Isometric AI Core Prism Satellite (glides diagonally on scroll) */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagRightX, y: m.diagRightY }}
          className="absolute top-[28%] right-[6%] w-[clamp(112px,13vw,176px)] will-change-transform sm:top-[24%] sm:right-[14%]"
        >
          <div
            className={`relative ${anim('ai-float-slow')}`}
            style={cssVars({ '--float-x': '8px', '--float-y': '-14px', '--float-rot': '2deg' })}
          >
            <svg viewBox="0 0 180 180" fill="none" className="h-auto w-full drop-shadow-md">
              {/* Top isometric facet */}
              <polygon
                points="90,22 152,56 90,90 28,56"
                fill="#ECFEFF"
                fillOpacity="0.88"
                stroke="#0F766E"
                strokeWidth="1.6"
              />
              {/* Left isometric facet */}
              <polygon
                points="28,56 90,90 90,156 28,122"
                fill="#CCFBF1"
                fillOpacity="0.82"
                stroke="#0F766E"
                strokeWidth="1.6"
              />
              {/* Right isometric facet */}
              <polygon
                points="90,90 152,56 152,122 90,156"
                fill="#DBEAFE"
                fillOpacity="0.82"
                stroke="#2563EB"
                strokeWidth="1.6"
              />
              {/* AI Neural Lattice on cube faces */}
              <circle cx="90" cy="56" r="8" fill="#0F766E" fillOpacity="0.24" stroke="#0F766E" />
              <circle cx="90" cy="56" r="3" fill="#0F766E" />
              <path
                d="M52 78 L72 90 M52 102 L74 114 M110 92 L134 79 M110 116 L134 103"
                stroke="#0F766E"
                strokeOpacity="0.7"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <div className="mt-1 flex justify-center">
              <span className="rounded-full border border-teal-800/25 bg-white/60 px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#0F172A] backdrop-blur-sm">
                AI CORE // AUTO
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right-Flank Holographic Code & Cluster Terminal Entity (Clear of Left-Side Metrics) */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.diagRightY }}
          className="absolute top-[52%] right-[3%] hidden w-44 will-change-transform xl:block"
        >
          <HoloCodeWindowSprite
            title="K8S // 29-NODES"
            accent="#0F766E"
            secondary="#2563EB"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Orbiting Server Monolith Rack Stack (Upper-Center-Right Open Pocket) */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagRightX, y: m.diagLeftY }}
          className="absolute top-[11%] left-[56%] hidden w-36 will-change-transform xl:block"
        >
          <ServerMonolithRackSprite
            primary="#0F766E"
            secondary="#2563EB"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Isometric Linux Server Prism Satellite (left-lower margin, counter-diagonal on scroll) */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.diagLeftY }}
          className="absolute bottom-[16%] left-[2%] hidden w-[clamp(110px,12vw,165px)] will-change-transform md:block"
        >
          <div
            className={`relative ${anim('ai-float-slow')}`}
            style={cssVars({
              '--float-x': '-6px',
              '--float-y': '-12px',
              '--float-rot': '-1.8deg',
              '--ai-duration': '8.8s',
              '--ai-delay': '-2.5s',
            })}
          >
            <svg viewBox="0 0 170 170" fill="none" className="h-auto w-full drop-shadow-md">
              {/* Bottom blade */}
              <polygon
                points="85,96 142,122 85,148 28,122"
                fill="#E2E8F0"
                fillOpacity="0.86"
                stroke="#334155"
                strokeWidth="1.4"
              />
              {/* Middle blade */}
              <polygon
                points="85,64 142,90 85,116 28,90"
                fill="#F1F5F9"
                fillOpacity="0.9"
                stroke="#0F766E"
                strokeWidth="1.5"
              />
              {/* Top blade */}
              <polygon
                points="85,32 142,58 85,84 28,58"
                fill="#FFFFFF"
                fillOpacity="0.92"
                stroke="#2563EB"
                strokeWidth="1.5"
              />
              <circle cx="85" cy="58" r="4.5" fill="#10B981" />
              <circle cx="98" cy="64" r="3" fill="#38BDF8" />
              <circle cx="85" cy="90" r="4" fill="#0F766E" />
            </svg>
            <div className="mt-1 flex justify-center">
              <span className="rounded-full border border-slate-900/20 bg-white/60 px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#0F172A] backdrop-blur-sm">
                29+ LINUX VMs
              </span>
            </div>
          </div>
        </motion.div>

        {/* Autonomous 2D AI Copilot Drone flying on Right Horizon */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideLeft, y: m.diagLeftY }}
          className="absolute right-[3%] bottom-[16%] w-[clamp(96px,11vw,146px)] will-change-transform sm:right-[7%]"
        >
          <AiBotDroneSprite
            idPrefix={`${uid}-day`}
            primary="#0F766E"
            secondary="#2563EB"
            accent="#10B981"
            badge="AI AGENT"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </DepthPlane>
    </>
  );
}

/**
 * Ch2 ALI CORP — Cyber Fortress & Defense ('gallery')
 * - Back: Dark defense aurora & radar grid arcs
 * - Mid: Rotating 2D sweeping radar cone + floating hexagonal Kernel/WAF shield
 * - Fore: Deflected crimson-to-teal telemetry sine pulses + parallax cyber drone nodes
 */
function GalleryCyberDefenseLayers({
  uid,
  m,
  reducedMotion,
}: {
  uid: string;
  m: MotionPlaneMetrics;
  reducedMotion: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <>
      {/* BACK PLANE: Cyber Defense Aurora & Concentric Perimeter Arcs */}
      <DepthPlane
        testId="tech-ai-layer-gallery-back"
        scrollY={m.yBack}
        scrollScale={m.scaleBack}
        pointerX={m.pxBack}
        pointerY={m.pyBack}
        reducedMotion={reducedMotion}
      >
        <div
          className={`absolute inset-0 ${anim('ai-aurora-shift')}`}
          style={{
            background:
              'radial-gradient(ellipse 62% 56% at 78% 28%, rgba(20, 184, 166, 0.22), rgba(56, 189, 248, 0.1) 52%, transparent 78%)',
            ...cssVars({ '--ai-duration': '15s' }),
          }}
        />
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-45"
        >
          <circle cx="1090" cy="270" r="360" stroke="#2DD4BF" strokeOpacity="0.22" strokeDasharray="8 10" />
          <circle cx="1090" cy="270" r="270" stroke="#38BDF8" strokeOpacity="0.2" />
          <path d="M 620 270 H 1440 M 1090 0 V 660" stroke="#94A3B8" strokeOpacity="0.18" strokeDasharray="4 6" />
        </svg>
      </DepthPlane>

      {/* MID PLANE: Sweeping 2D Radar Cone + Floating Hexagonal Kernel/WAF Shield */}
      <DepthPlane
        testId="tech-ai-layer-gallery-mid"
        scrollX={m.xMid}
        scrollY={m.yMid}
        pointerX={m.pxMid}
        pointerY={m.pyMid}
        reducedMotion={reducedMotion}
      >
        {/* Rotating 2D Radar Scanner Dish (Upper-Right Zone) */}
        <div className="absolute top-[5%] right-[3%] h-[clamp(190px,24vw,330px)] w-[clamp(190px,24vw,330px)] sm:right-[6%]">
          <svg viewBox="0 0 280 280" fill="none" className="absolute inset-0 h-full w-full">
            <circle cx="140" cy="140" r="126" stroke="#2DD4BF" strokeOpacity="0.35" strokeWidth="1.3" />
            <circle cx="140" cy="140" r="88" stroke="#38BDF8" strokeOpacity="0.28" strokeDasharray="4 5" />
            <circle cx="140" cy="140" r="46" stroke="#2DD4BF" strokeOpacity="0.35" />
            <line x1="140" y1="10" x2="140" y2="270" stroke="#2DD4BF" strokeOpacity="0.22" />
            <line x1="10" y1="140" x2="270" y2="140" stroke="#2DD4BF" strokeOpacity="0.22" />
          </svg>

          {/* Sweeping Radar Wedge */}
          <div
            className={`absolute inset-0 ${anim('ai-radar-sweep')}`}
            style={cssVars({ '--ai-duration': '6.5s' })}
          >
            <svg viewBox="0 0 280 280" fill="none" className="h-full w-full">
              <defs>
                <linearGradient id={`${uid}-radar-cone`} x1="140" y1="140" x2="250" y2="60" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
                </linearGradient>
              </defs>
              <path
                d="M 140 140 L 140 16 A 124 124 0 0 1 244 74 Z"
                fill={`url(#${uid}-radar-cone)`}
              />
              <line x1="140" y1="140" x2="140" y2="16" stroke="#5EEAD4" strokeWidth="2" strokeOpacity="0.85" />
            </svg>
          </div>

          {/* Pulsing Radar Mitigation Blips */}
          <div
            className={`absolute top-[28%] left-[63%] size-2.5 rounded-full bg-teal-300 shadow-[0_0_12px_#5EEAD4] ${anim('ai-pulse-glow')}`}
            style={cssVars({ '--ai-duration': '3.8s' })}
          />
          <div
            className={`absolute top-[64%] left-[32%] size-2 rounded-full bg-rose-400 shadow-[0_0_10px_#FB7185] ${anim('ai-pulse-glow')}`}
            style={cssVars({ '--ai-duration': '4.4s', '--ai-delay': '-1.6s' })}
          />
        </div>

        {/* Floating Hexagonal Kernel / WAF 2D Shield Geometry */}
        <div
          className={`absolute top-[36%] right-[13%] w-[clamp(124px,14vw,190px)] ${anim('ai-float-slow')}`}
          style={cssVars({ '--float-x': '-8px', '--float-y': '-14px', '--float-rot': '1.6deg' })}
        >
          <div className="relative">
            <div
              className={`absolute -inset-4 ${anim('ai-orbit-counter')}`}
              style={cssVars({ '--ai-duration': '28s' })}
            >
              <svg viewBox="0 0 200 200" fill="none" className="h-full w-full">
                <circle cx="100" cy="100" r="90" stroke="#38BDF8" strokeOpacity="0.32" strokeDasharray="6 8" />
                <circle cx="100" cy="10" r="3.5" fill="#5EEAD4" />
              </svg>
            </div>
            <svg viewBox="0 0 180 180" fill="none" className="relative h-auto w-full drop-shadow-[0_0_18px_rgba(45,212,191,0.3)]">
              <polygon
                points="90,14 156,52 156,128 90,166 24,128 24,52"
                fill="#0B1B2E"
                fillOpacity="0.58"
                stroke="#2DD4BF"
                strokeWidth="2"
              />
              <polygon
                points="90,32 140,61 140,119 90,148 40,119 40,61"
                fill="#14B8A6"
                fillOpacity="0.14"
                stroke="#5EEAD4"
                strokeOpacity="0.7"
                strokeWidth="1.3"
              />
              <path
                d="M90 52 L118 64 V92 C118 110 105 123 90 130 C75 123 62 110 62 92 V64 Z"
                fill="#0F766E"
                fillOpacity="0.32"
                stroke="#5EEAD4"
                strokeWidth="1.8"
              />
              <path d="M78 91 L87 100 L104 82" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="mt-1 flex justify-center">
              <span className="rounded-full border border-teal-300/35 bg-slate-950/55 px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-teal-200 backdrop-blur-sm">
                OWASP WAF · KERNEL
              </span>
            </div>
          </div>
        </div>
      </DepthPlane>

      {/* FORE PLANE: Deflected Crimson-to-Teal Telemetry Sine Pulses & Cyber Drone Nodes */}
      <DepthPlane
        testId="tech-ai-layer-gallery-fore"
        scrollX={m.xFore}
        scrollY={m.yFore}
        pointerX={m.pxFore}
        pointerY={m.pyFore}
        reducedMotion={reducedMotion}
      >
        {/* Deflected Crimson -> Teal Telemetry Wave Band (Lower-Right / Right Flank) */}
        <div className="absolute right-[2%] bottom-[10%] w-[clamp(240px,32vw,440px)] opacity-85">
          <div className="relative h-28 w-full">
            <svg viewBox="0 0 420 120" fill="none" className="h-full w-full">
              {/* Incoming crimson attack sine wave */}
              <path
                d="M 10 60 Q 45 25, 80 60 T 150 60 T 205 60"
                stroke="#FB7185"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              {/* Hexagonal deflection firewall barrier */}
              <line x1="210" y1="16" x2="210" y2="104" stroke="#5EEAD4" strokeWidth="2.4" />
              <polygon
                points="210,44 224,52 224,68 210,76 196,68 196,52"
                fill="#0F766E"
                fillOpacity="0.45"
                stroke="#5EEAD4"
                strokeWidth="1.6"
              />
              {/* Deflected stabilized teal sine wave */}
              <path
                d="M 216 60 Q 250 38, 285 60 T 355 60 T 410 60"
                stroke="#2DD4BF"
                strokeWidth="2.2"
              />
            </svg>

            {/* Crimson incoming packet -> barrier */}
            <div
              className={`absolute top-[47%] left-[4%] size-2.5 rounded-full bg-rose-400 shadow-[0_0_10px_#FB7185] ${anim('ai-packet-flow')}`}
              style={cssVars({ '--packet-dx': '175px', '--packet-dy': '0px', '--ai-duration': '3.1s' })}
            />
            {/* Deflected teal packet -> outbound */}
            <div
              className={`absolute top-[47%] left-[51%] size-2.5 rounded-full bg-teal-300 shadow-[0_0_12px_#5EEAD4] ${anim('ai-packet-flow')}`}
              style={cssVars({
                '--packet-dx': '180px',
                '--packet-dy': '0px',
                '--ai-duration': '3.1s',
                '--ai-delay': '-1.4s',
              })}
            />
          </div>
        </div>

        {/* Cyber Defense Drone Node A (Top-Left Margin) */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.diagLeftY }}
          className="absolute top-[11%] left-[2%] hidden w-32 will-change-transform lg:block"
        >
          <div
            className={`flex items-center gap-2 rounded-full border border-teal-400/35 bg-slate-950/55 px-2.5 py-1 backdrop-blur-sm ${anim('ai-float-slow')}`}
            style={cssVars({ '--float-x': '6px', '--float-y': '-10px', '--ai-duration': '7.8s' })}
          >
            <svg viewBox="0 0 28 28" fill="none" className="size-6 shrink-0">
              <polygon points="14,2 25,14 14,26 3,14" stroke="#5EEAD4" strokeWidth="1.5" fill="#0F766E" fillOpacity="0.28" />
              <circle cx="14" cy="14" r="3" fill="#5EEAD4" />
            </svg>
            <span className="font-mono text-[9px] font-bold text-teal-200">FAIL2BAN 87K+</span>
          </div>
        </motion.div>

        {/* Cyber Defense Drone Node B (Bottom-Left Margin) */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagRightX, y: m.diagRightY }}
          className="absolute bottom-[18%] left-[4%] hidden w-36 will-change-transform md:block"
        >
          <div
            className={`flex items-center gap-2 rounded-full border border-cyan-300/35 bg-slate-950/55 px-2.5 py-1 backdrop-blur-sm ${anim('ai-float-slow')}`}
            style={cssVars({
              '--float-x': '-6px',
              '--float-y': '-12px',
              '--ai-duration': '8.4s',
              '--ai-delay': '-2.2s',
            })}
          >
            <svg viewBox="0 0 28 28" fill="none" className="size-6 shrink-0">
              <rect x="6" y="6" width="16" height="16" rx="3" transform="rotate(45 14 14)" stroke="#38BDF8" strokeWidth="1.5" fill="#0284C7" fillOpacity="0.22" />
              <circle cx="14" cy="14" r="3" fill="#38BDF8" />
            </svg>
            <span className="font-mono text-[9px] font-bold text-sky-200">PHP2SHELL GUARD</span>
          </div>
        </motion.div>

        {/* Additional Gallery Entities: Server Blade Tower + Security Holo Terminal + Security Chip */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideRight, y: m.diagLeftY }}
          className="absolute top-[22%] left-[42%] hidden w-36 will-change-transform lg:block"
        >
          <ServerMonolithRackSprite
            primary="#2DD4BF"
            secondary="#38BDF8"
            darkSurface
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.planeY2 }}
          className="absolute top-[60%] left-[43%] hidden w-44 will-change-transform xl:block"
        >
          <HoloCodeWindowSprite
            title="IPTABLES // DROP"
            accent="#2DD4BF"
            secondary="#F59E0B"
            darkSurface
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideLeft, y: m.diagRightY }}
          className="absolute right-[24%] bottom-[22%] hidden w-28 will-change-transform lg:block"
        >
          <NeuralChipProcessorSprite
            idPrefix={`${uid}-gal-chip`}
            primary="#2DD4BF"
            secondary="#F59E0B"
            label="KERNEL WAF"
            darkSurface
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </DepthPlane>
    </>
  );
}

/**
 * Ch3 Gemini AIOps — Neural Engine ('observatory')
 * - Back: Synaptic constellation graph with pulsing AI neurons + aurora glow
 * - Mid: Rotating 2D AI Neural Core prism + multi-ring orbital astrolabe
 * - Fore: Drifting 2D AI telemetry chips (GEMINI AI, RCA -95%, ML LOGS) sliding across scroll
 */
function ObservatoryNeuralLayers({
  uid,
  m,
  reducedMotion,
}: {
  uid: string;
  m: MotionPlaneMetrics;
  reducedMotion: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  const neurons = [
    { top: '18%', left: '14%', color: '#A78BFA', delay: '0s' },
    { top: '12%', left: '46%', color: '#34D399', delay: '-1.1s' },
    { top: '24%', left: '66%', color: '#38BDF8', delay: '-2.3s' },
    { top: '48%', left: '84%', color: '#A78BFA', delay: '-0.8s' },
    { top: '72%', left: '19%', color: '#34D399', delay: '-2.8s' },
    { top: '76%', left: '78%', color: '#38BDF8', delay: '-1.7s' },
  ];

  return (
    <>
      {/* BACK PLANE: Cosmic Indigo-Emerald Nebula + Glowing Synaptic Constellation Graph */}
      <DepthPlane
        testId="tech-ai-layer-observatory-back"
        scrollY={m.yBack}
        scrollScale={m.scaleBack}
        pointerX={m.pxBack}
        pointerY={m.pyBack}
        reducedMotion={reducedMotion}
      >
        <div
          className={`absolute inset-0 ${anim('ai-aurora-shift')}`}
          style={{
            background:
              'radial-gradient(ellipse 64% 58% at 74% 28%, rgba(139, 92, 246, 0.24), rgba(52, 211, 153, 0.12) 52%, transparent 80%)',
            ...cssVars({ '--ai-duration': '14s' }),
          }}
        />

        {/* Synaptic Constellation Edges */}
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-65"
        >
          <defs>
            <linearGradient id={`${uid}-synapse`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <path
            d="M 200 162 L 662 108 L 950 216 L 1210 432 L 1123 684 L 274 648 Z"
            stroke={`url(#${uid}-synapse)`}
            strokeWidth="1.4"
            strokeDasharray="6 6"
          />
          <path
            d="M 200 162 L 950 216 M 662 108 L 1210 432 M 950 216 L 1123 684"
            stroke="#818CF8"
            strokeOpacity="0.35"
            strokeWidth="1.15"
          />
        </svg>

        {/* Pulsing AI Neuron Nodes */}
        {neurons.map((node, idx) => (
          <div
            key={idx}
            style={{ top: node.top, left: node.left }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div
              className={`size-5 rounded-full ${anim('ai-pulse-glow')}`}
              style={{
                background: `radial-gradient(circle, ${node.color} 0%, transparent 72%)`,
                ...cssVars({ '--ai-duration': '4.2s', '--ai-delay': node.delay }),
              }}
            />
          </div>
        ))}
      </DepthPlane>

      {/* MID PLANE: Rotating 2D AI Neural Core Prism + Multi-Ring Orbital Astrolabe */}
      <DepthPlane
        testId="tech-ai-layer-observatory-mid"
        scrollX={m.xMid}
        scrollY={m.yMid}
        pointerX={m.pxMid}
        pointerY={m.pyMid}
        reducedMotion={reducedMotion}
      >
        {/* Main Orbital Astrolabe + Neural Core Prism (Upper-Right Zone) */}
        <div className="absolute top-[6%] right-[4%] h-[clamp(200px,25vw,350px)] w-[clamp(200px,25vw,350px)] sm:right-[6%]">
          <div
            className={`absolute inset-0 ${anim('ai-orbit-spin')}`}
            style={cssVars({ '--ai-duration': '30s' })}
          >
            <svg viewBox="0 0 320 320" fill="none" className="h-full w-full">
              <circle
                cx="160"
                cy="160"
                r="146"
                stroke="#A78BFA"
                strokeOpacity="0.48"
                strokeWidth="1.6"
                strokeDasharray="12 7"
              />
              <circle cx="160" cy="14" r="5" fill="#34D399" />
              <circle cx="306" cy="160" r="4" fill="#A78BFA" />
              <path
                d="M 160 24 A 136 136 0 0 1 286 108"
                stroke="#34D399"
                strokeOpacity="0.7"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div
            className={`absolute inset-[13%] ${anim('ai-orbit-counter')}`}
            style={cssVars({ '--ai-duration': '22s' })}
          >
            <svg viewBox="0 0 240 240" fill="none" className="h-full w-full">
              <circle
                cx="120"
                cy="120"
                r="102"
                stroke="#38BDF8"
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeDasharray="5 6"
              />
              <circle cx="38" cy="182" r="4.5" fill="#38BDF8" />
              <path
                d="M 22 120 A 98 98 0 0 1 120 22"
                stroke="#A78BFA"
                strokeOpacity="0.75"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Center Faceted 2D AI Neural Core Prism */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={`w-[44%] ${anim('ai-float-slow')}`}
              style={cssVars({ '--float-x': '4px', '--float-y': '-10px', '--float-rot': '2.4deg' })}
            >
              <svg viewBox="0 0 140 140" fill="none" className="h-auto w-full drop-shadow-[0_0_22px_rgba(167,139,250,0.45)]">
                <defs>
                  <linearGradient id={`${uid}-prism-l`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#312E81" stopOpacity="0.78" />
                  </linearGradient>
                  <linearGradient id={`${uid}-prism-r`} x1="1" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#0F766E" stopOpacity="0.78" />
                  </linearGradient>
                </defs>
                <polygon points="70,12 118,68 70,92" fill={`url(#${uid}-prism-r)`} stroke="#5EEAD4" strokeWidth="1.5" />
                <polygon points="70,12 22,68 70,92" fill={`url(#${uid}-prism-l)`} stroke="#C4B5FD" strokeWidth="1.5" />
                <polygon points="22,68 70,92 70,128" fill="#1E1B4B" fillOpacity="0.78" stroke="#A78BFA" strokeWidth="1.4" />
                <polygon points="118,68 70,92 70,128" fill="#064E3B" fillOpacity="0.78" stroke="#34D399" strokeWidth="1.4" />
                <circle cx="70" cy="70" r="7" fill="#F8FAFC" fillOpacity="0.92" />
              </svg>
            </div>
          </div>
        </div>

        {/* Lower-Left Secondary Astrolabe Ring */}
        <div
          className={`absolute bottom-[8%] left-[2%] hidden h-40 w-40 opacity-50 sm:block ${anim('ai-orbit-spin')}`}
          style={cssVars({ '--ai-duration': '42s' })}
        >
          <svg viewBox="0 0 160 160" fill="none" className="h-full w-full">
            <circle cx="80" cy="80" r="70" stroke="#34D399" strokeOpacity="0.48" strokeDasharray="6 6" />
            <circle cx="80" cy="80" r="46" stroke="#A78BFA" strokeOpacity="0.4" />
          </svg>
        </div>
      </DepthPlane>

      {/* FORE PLANE: Drifting 2D AI Telemetry Chips Sliding Horizontally & Vertically on Scroll */}
      <DepthPlane
        testId="tech-ai-layer-observatory-fore"
        scrollX={m.xFore}
        scrollY={m.yFore}
        pointerX={m.pxFore}
        pointerY={m.pyFore}
        reducedMotion={reducedMotion}
      >
        {/* Chip 1: GEMINI AI */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideRight, y: m.diagRightY }}
          className="absolute top-[22%] right-[16%] will-change-transform"
        >
          <div
            className={`flex items-center gap-2 rounded-full border border-indigo-300/40 bg-[#0B1228]/65 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-indigo-100 backdrop-blur-sm ${anim('ai-float-slow')}`}
            style={cssVars({ '--float-x': '8px', '--float-y': '-10px', '--ai-duration': '6.8s' })}
          >
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
            <span>AI ENGINE</span>
          </div>
        </motion.div>

        {/* Chip 2: RCA -95% */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideLeft, y: m.diagLeftY }}
          className="absolute top-[52%] right-[4%] will-change-transform"
        >
          <div
            className={`flex items-center gap-2 rounded-full border border-emerald-300/40 bg-[#0B1228]/65 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-emerald-200 backdrop-blur-sm ${anim('ai-float-slow')}`}
            style={cssVars({
              '--float-x': '-8px',
              '--float-y': '-12px',
              '--ai-duration': '7.6s',
              '--ai-delay': '-2.1s',
            })}
          >
            <span className="size-2 rounded-full bg-cyan-300 shadow-[0_0_8px_#67E8F9]" />
            <span>RCA -95%</span>
          </div>
        </motion.div>

        {/* Chip 3: ML LOGS */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideRight, y: m.diagLeftY }}
          className="absolute bottom-[16%] left-[6%] hidden will-change-transform sm:block"
        >
          <div
            className={`flex items-center gap-2 rounded-full border border-sky-300/35 bg-[#0B1228]/65 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-sky-100 backdrop-blur-sm ${anim('ai-float-slow')}`}
            style={cssVars({
              '--float-x': '6px',
              '--float-y': '-11px',
              '--ai-duration': '8.2s',
              '--ai-delay': '-3.4s',
            })}
          >
            <span className="size-2 rounded-full bg-violet-400 shadow-[0_0_8px_#A78BFA]" />
            <span>ML LOGS</span>
          </div>
        </motion.div>

        {/* Observatory Extra 2D AI Entities: Gemini Bot Companion, Tensor NPU Chip & Holo RCA Window */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.crestY }}
          className="absolute top-[14%] left-[44%] hidden w-[clamp(96px,10vw,138px)] will-change-transform md:block"
        >
          <AiBotDroneSprite
            idPrefix={`${uid}-obs-bot`}
            primary="#A78BFA"
            secondary="#34D399"
            accent="#38BDF8"
            badge="AIOPS BOT"
            darkSurface
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideLeft, y: m.planeY1 }}
          className="absolute bottom-[18%] left-[36%] hidden w-44 will-change-transform lg:block"
        >
          <HoloCodeWindowSprite
            title="RCA // 8.4s"
            accent="#34D399"
            secondary="#A78BFA"
            darkSurface
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.crestX, y: m.diagRightY }}
          className="absolute right-[24%] bottom-[12%] hidden w-28 will-change-transform xl:block"
        >
          <NeuralChipProcessorSprite
            idPrefix={`${uid}-obs-chip`}
            primary="#A78BFA"
            secondary="#34D399"
            label="AI NPU"
            darkSurface
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </DepthPlane>
    </>
  );
}

/**
 * Ch4 Full-Stack & AI Architecture ('courtyard')
 * - Back: Warm sunlit caustic shimmer + architectural axis guides
 * - Mid: Exploded 2D isometric UI / API / DB glass planes moving at staggered scroll speeds + orbiting API gears
 * - Fore: Luminous AI circuit traces + animated telemetry packets along colonnade margins
 */
function CourtyardFullstackLayers({
  uid,
  m,
  reducedMotion,
}: {
  uid: string;
  m: MotionPlaneMetrics;
  reducedMotion: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <>
      {/* BACK PLANE: Sunlit Architectural Caustics & Guides */}
      <DepthPlane
        testId="tech-ai-layer-courtyard-back"
        scrollY={m.yBack}
        scrollScale={m.scaleBack}
        pointerX={m.pxBack}
        pointerY={m.pyBack}
        reducedMotion={reducedMotion}
      >
        <div
          className={`absolute inset-0 ${anim('ai-aurora-shift')}`}
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 78% 24%, rgba(251, 191, 36, 0.18), rgba(56, 189, 248, 0.14) 52%, transparent 80%)',
            ...cssVars({ '--ai-duration': '15s' }),
          }}
        />
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-45"
        >
          <path d="M 96 0 V 900 M 1344 0 V 900" stroke="#0F766E" strokeOpacity="0.22" strokeDasharray="6 8" />
          <circle cx="1180" cy="240" r="190" stroke="#B45309" strokeOpacity="0.2" strokeDasharray="5 7" />
        </svg>
      </DepthPlane>

      {/* MID PLANE: Staggered Exploded 2D Isometric UI / API / DB Glass Planes + Orbiting API Gears */}
      <DepthPlane
        testId="tech-ai-layer-courtyard-mid"
        scrollX={m.xMid}
        scrollY={m.yMid}
        pointerX={m.pxMid}
        pointerY={m.pyMid}
        reducedMotion={reducedMotion}
      >
        {/* Exploded 2D Isometric Stack (Upper-Right Open Arch Space) */}
        <div className="absolute top-[8%] right-[4%] h-[clamp(210px,26vw,340px)] w-[clamp(185px,22vw,280px)] sm:right-[6%]">
          {/* Plane 1: UI Layer (Fastest staggered scroll drift) */}
          <motion.div
            style={reducedMotion ? undefined : { y: m.planeY1 }}
            className="absolute inset-x-0 top-0 will-change-transform"
          >
            <div className={anim('ai-float-slow')} style={cssVars({ '--float-y': '-8px', '--ai-duration': '6.5s' })}>
              <svg viewBox="0 0 240 110" fill="none" className="h-auto w-full drop-shadow-sm">
                <polygon
                  points="120,10 226,52 120,94 14,52"
                  fill="#EFF6FF"
                  fillOpacity="0.72"
                  stroke="#2563EB"
                  strokeWidth="1.5"
                />
                <path d="M74 44 L120 26 L166 44 M74 58 L120 76 L166 58" stroke="#2563EB" strokeOpacity="0.55" strokeWidth="1.2" />
                <text x="120" y="55" textAnchor="middle" fill="#1E3A8A" fontFamily="var(--font-mono)" fontSize="9.5" fontWeight="700">
                  UI · REACT 19 / NEXT
                </text>
              </svg>
            </div>
          </motion.div>

          {/* Plane 2: API Layer (Mid staggered scroll drift) */}
          <motion.div
            style={reducedMotion ? undefined : { y: m.planeY2 }}
            className="absolute inset-x-0 top-[28%] will-change-transform"
          >
            <div
              className={anim('ai-float-slow')}
              style={cssVars({ '--float-y': '-6px', '--ai-duration': '7.4s', '--ai-delay': '-1.8s' })}
            >
              <svg viewBox="0 0 240 110" fill="none" className="h-auto w-full drop-shadow-sm">
                <polygon
                  points="120,10 226,52 120,94 14,52"
                  fill="#F0FDFA"
                  fillOpacity="0.76"
                  stroke="#0F766E"
                  strokeWidth="1.6"
                />
                <circle cx="76" cy="52" r="4" fill="#0F766E" />
                <circle cx="164" cy="52" r="4" fill="#0F766E" />
                <text x="120" y="55" textAnchor="middle" fill="#134E4A" fontFamily="var(--font-mono)" fontSize="9.5" fontWeight="700">
                  API · SPRING / LARAVEL
                </text>
              </svg>
            </div>
          </motion.div>

          {/* Plane 3: DB Layer (Slowest staggered scroll drift) */}
          <motion.div
            style={reducedMotion ? undefined : { y: m.planeY3 }}
            className="absolute inset-x-0 top-[56%] will-change-transform"
          >
            <div
              className={anim('ai-float-slow')}
              style={cssVars({ '--float-y': '-5px', '--ai-duration': '8.2s', '--ai-delay': '-3.2s' })}
            >
              <svg viewBox="0 0 240 110" fill="none" className="h-auto w-full drop-shadow-sm">
                <polygon
                  points="120,10 226,52 120,94 14,52"
                  fill="#FFFBEB"
                  fillOpacity="0.78"
                  stroke="#B45309"
                  strokeWidth="1.5"
                />
                <text x="120" y="55" textAnchor="middle" fill="#78350F" fontFamily="var(--font-mono)" fontSize="9.5" fontWeight="700">
                  DB · MYSQL GTID / REDIS
                </text>
              </svg>
            </div>
          </motion.div>
        </div>

        {/* Interlocking Orbiting API Gears (Left Margin) */}
        <div className="absolute top-[18%] left-[2%] hidden h-32 w-32 opacity-65 sm:block">
          <div
            className={`absolute top-0 left-0 h-20 w-20 ${anim('ai-orbit-spin')}`}
            style={cssVars({ '--ai-duration': '22s' })}
          >
            <svg viewBox="0 0 80 80" fill="none" className="h-full w-full">
              <circle cx="40" cy="40" r="24" stroke="#0F766E" strokeWidth="4" strokeDasharray="6 5" />
              <circle cx="40" cy="40" r="14" stroke="#0F766E" strokeWidth="1.6" fill="#CCFBF1" fillOpacity="0.4" />
            </svg>
          </div>
          <div
            className={`absolute right-1 bottom-1 h-14 w-14 ${anim('ai-orbit-counter')}`}
            style={cssVars({ '--ai-duration': '16s' })}
          >
            <svg viewBox="0 0 60 60" fill="none" className="h-full w-full">
              <circle cx="30" cy="30" r="18" stroke="#B45309" strokeWidth="3.5" strokeDasharray="5 4" />
              <circle cx="30" cy="30" r="9" stroke="#B45309" strokeWidth="1.4" fill="#FEF3C7" fillOpacity="0.45" />
            </svg>
          </div>
        </div>
      </DepthPlane>

      {/* FORE PLANE: Luminous AI Circuit Traces + Animated Telemetry Packets */}
      <DepthPlane
        testId="tech-ai-layer-courtyard-fore"
        scrollX={m.xFore}
        scrollY={m.yFore}
        pointerX={m.pxFore}
        pointerY={m.pyFore}
        reducedMotion={reducedMotion}
      >
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-circuit`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0F766E" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path d="M 64 210 V 580 L 128 644" stroke={`url(#${uid}-circuit)`} strokeWidth="1.8" />
          <path d="M 1378 240 V 640 L 1316 702" stroke={`url(#${uid}-circuit)`} strokeWidth="1.8" />
          <circle cx="64" cy="210" r="4" fill="#0F766E" />
          <circle cx="1378" cy="240" r="4" fill="#B45309" />
        </svg>

        {/* Packet traveling down left margin PCB bus */}
        <div
          className={`absolute top-[24%] left-[4.3%] h-4 w-2 rounded-full bg-teal-500 shadow-[0_0_10px_rgba(15,118,110,0.75)] ${anim('ai-packet-flow')}`}
          style={cssVars({ '--packet-dx': '0px', '--packet-dy': '310px', '--ai-duration': '4.2s' })}
        />

        {/* Packet traveling down right margin PCB bus */}
        <div
          className={`absolute top-[27%] right-[4.1%] h-4 w-2 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(217,119,6,0.75)] ${anim('ai-packet-flow')}`}
          style={cssVars({
            '--packet-dx': '0px',
            '--packet-dy': '330px',
            '--ai-duration': '4.6s',
            '--ai-delay': '-2s',
          })}
        />

        {/* Courtyard Extra 2D Tech & AI Entities: Builder Bot, API Holo Frame & Full-Stack Server Stack */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.crestY }}
          className="absolute right-[10%] bottom-[16%] hidden w-[clamp(96px,10vw,138px)] will-change-transform md:block"
        >
          <AiBotDroneSprite
            idPrefix={`${uid}-crt-bot`}
            primary="#0F766E"
            secondary="#D97706"
            accent="#2563EB"
            badge="STACK AGENT"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideRight, y: m.diagRightY }}
          className="absolute bottom-[20%] left-[4%] hidden w-44 will-change-transform lg:block"
        >
          <HoloCodeWindowSprite
            title="REST // WEBSOCKET"
            accent="#0F766E"
            secondary="#D97706"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.crestX, y: m.planeY2 }}
          className="absolute top-[16%] left-[46%] hidden w-36 will-change-transform xl:block"
        >
          <ServerMonolithRackSprite
            primary="#0F766E"
            secondary="#D97706"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </DepthPlane>
    </>
  );
}

/**
 * Ch5 Strategic Endgame ('alabaster')
 * - Back: Optical 2D isometric perspective chessboard circuit grid + rising light caustics
 * - Mid: Floating stylized 2D microchip-inlaid Chess Knight vector illustration + slow orbital arc
 * - Fore: Crisp subtle telemetry coordinates & circuit packets suited for dark editorial ink
 */
function AlabasterChessboardLayers({
  uid,
  m,
  reducedMotion,
}: {
  uid: string;
  m: MotionPlaneMetrics;
  reducedMotion: boolean;
}) {
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <>
      {/* BACK PLANE: Optical 2D Isometric Perspective Chessboard Circuit Grid & Rising Caustics */}
      <DepthPlane
        testId="tech-ai-layer-alabaster-back"
        scrollY={m.yBack}
        scrollScale={m.scaleBack}
        pointerX={m.pxBack}
        pointerY={m.pyBack}
        reducedMotion={reducedMotion}
      >
        {/* Rising Soft Light Caustics */}
        <div
          className={`absolute -bottom-12 left-[-5%] h-[70%] w-[110%] ${anim('ai-aurora-shift')}`}
          style={{
            background:
              'radial-gradient(ellipse 58% 50% at 76% 36%, rgba(20, 184, 166, 0.1), rgba(37, 99, 235, 0.07) 52%, transparent 80%)',
            ...cssVars({ '--ai-duration': '16s' }),
          }}
        />

        {/* Isometric Chessboard Circuit Perspective Plane */}
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <g stroke="#0F766E" strokeOpacity="0.16" strokeWidth="1.2">
            {/* Perspective isometric grid lines */}
            <path d="M 480 880 L 980 560 M 620 880 L 1120 560 M 760 880 L 1260 560 M 900 880 L 1400 560 M 1040 880 L 1480 598" />
            <path d="M 540 842 H 1390 M 635 780 H 1410 M 730 718 H 1430 M 825 656 H 1440 M 920 594 H 1440" />
          </g>
          {/* Subtle alternating translucent chessboard tiles */}
          <g fill="#0F766E" fillOpacity="0.055">
            <polygon points="730,718 870,718 775,780 635,780" />
            <polygon points="1010,718 1150,718 1055,780 915,780" />
            <polygon points="870,656 1010,656 915,718 775,718" />
            <polygon points="1150,656 1290,656 1195,718 1055,718" />
          </g>
          {/* Circuit node dots on strategic squares */}
          <circle cx="850" cy="748" r="3.5" fill="#0F766E" fillOpacity="0.45" />
          <circle cx="990" cy="686" r="3.5" fill="#2563EB" fillOpacity="0.4" />
        </svg>
      </DepthPlane>

      {/* MID PLANE: Floating Stylized 2D Microchip-Inlaid Chess Knight Illustration */}
      <DepthPlane
        testId="tech-ai-layer-alabaster-mid"
        scrollX={m.xMid}
        scrollY={m.yMid}
        pointerX={m.pxMid}
        pointerY={m.pyMid}
        reducedMotion={reducedMotion}
      >
        <div className="absolute top-[10%] right-[4%] w-[clamp(170px,22vw,285px)] sm:right-[7%]">
          <div className="relative">
            {/* Strategic Calculation Orbital Rings behind Knight */}
            <div
              className={`absolute -inset-6 ${anim('ai-orbit-spin')}`}
              style={cssVars({ '--ai-duration': '38s' })}
            >
              <svg viewBox="0 0 260 260" fill="none" className="h-full w-full">
                <circle
                  cx="130"
                  cy="130"
                  r="116"
                  stroke="#0F766E"
                  strokeOpacity="0.24"
                  strokeWidth="1.3"
                  strokeDasharray="8 8"
                />
                <circle cx="130" cy="14" r="3.5" fill="#0F766E" fillOpacity="0.65" />
                <circle cx="246" cy="130" r="3" fill="#2563EB" fillOpacity="0.65" />
              </svg>
            </div>

            {/* Stylized 2D Microchip-Inlaid Chess Knight Vector */}
            <div
              className={`relative ${anim('ai-float-slow')}`}
              style={cssVars({ '--float-x': '5px', '--float-y': '-13px', '--float-rot': '1.2deg', '--ai-duration': '8s' })}
            >
              <svg viewBox="0 0 220 240" fill="none" className="h-auto w-full drop-shadow-sm">
                <defs>
                  <linearGradient id={`${uid}-knight-fill`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.72" />
                  </linearGradient>
                </defs>

                {/* Knight Pedestal Base */}
                <path
                  d="M 56 206 H 164 L 154 184 H 66 Z"
                  fill={`url(#${uid}-knight-fill)`}
                  stroke="#0F172A"
                  strokeOpacity="0.62"
                  strokeWidth="1.7"
                />
                <rect x="48" y="206" width="124" height="12" rx="4" fill="#FFFFFF" fillOpacity="0.88" stroke="#0F172A" strokeOpacity="0.65" strokeWidth="1.7" />

                {/* Knight Sculpted Silhouette */}
                <path
                  d="M 74 184 C 76 146, 94 128, 102 114 C 84 114, 62 122, 50 108 C 44 100, 50 84, 64 72 L 88 48 L 96 26 L 114 40 C 142 46, 162 72, 162 112 C 162 142, 150 166, 148 184 Z"
                  fill={`url(#${uid}-knight-fill)`}
                  stroke="#0F172A"
                  strokeOpacity="0.72"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />

                {/* Etched Silicon Microchip Inlay inside Knight */}
                <g stroke="#0F766E" strokeWidth="1.4" strokeLinecap="round">
                  <rect x="108" y="84" width="26" height="26" rx="4" fill="#CCFBF1" fillOpacity="0.75" />
                  <rect x="115" y="91" width="12" height="12" rx="2" fill="#0F766E" fillOpacity="0.25" />
                  {/* Microchip Pins & Traces */}
                  <path d="M 108 91 H 96 M 108 97 H 92 L 80 86 M 108 103 H 98" />
                  <path d="M 134 91 H 146 M 134 97 H 149 M 134 103 H 144" />
                  <path d="M 115 84 V 68 M 127 84 V 72 M 121 110 V 146 L 106 164 M 128 110 V 158" stroke="#2563EB" />
                  <circle cx="80" cy="86" r="2.5" fill="#0F766E" />
                  <circle cx="106" cy="164" r="2.5" fill="#2563EB" />
                  <circle cx="128" cy="158" r="2.5" fill="#0F766E" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </DepthPlane>

      {/* FORE PLANE: Quiet Tactical Endgame Packets & Coordinates */}
      <DepthPlane
        testId="tech-ai-layer-alabaster-fore"
        scrollX={m.xFore}
        scrollY={m.yFore}
        pointerX={m.pxFore}
        pointerY={m.pyFore}
        reducedMotion={reducedMotion}
      >
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagRightX, y: m.diagRightY }}
          className="absolute right-[8%] bottom-[16%] hidden will-change-transform sm:block"
        >
          <span className="rounded-full border border-teal-800/20 bg-white/70 px-3 py-1 font-mono text-[9px] font-bold tracking-[0.16em] text-[#0F766E] backdrop-blur-xs">
            KNIGHT // e4 · d5 · READY
          </span>
        </motion.div>

        {/* Subtle Horizontal Chessboard Circuit Packet */}
        <div
          className={`absolute bottom-[24.2%] left-[52%] h-1.5 w-6 rounded-full bg-gradient-to-r from-teal-700/10 via-teal-600 to-blue-600/80 ${anim('ai-packet-flow')}`}
          style={cssVars({ '--packet-dx': '260px', '--packet-dy': '0px', '--ai-duration': '4.8s' })}
        />

        {/* Alabaster Extra 2D Endgame Entities: Strategy Chip + Holographic Chess Move Card */}
        <motion.div
          style={reducedMotion ? undefined : { x: m.diagLeftX, y: m.crestY }}
          className="absolute right-[26%] bottom-[14%] hidden w-28 will-change-transform lg:block"
        >
          <NeuralChipProcessorSprite
            idPrefix={`${uid}-ala-chip`}
            primary="#0F766E"
            secondary="#2563EB"
            label="STRATEGY AI"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        <motion.div
          style={reducedMotion ? undefined : { x: m.chipSlideLeft, y: m.diagLeftY }}
          className="absolute top-[26%] right-[28%] hidden w-40 will-change-transform xl:block"
        >
          <HoloCodeWindowSprite
            title="ENDGAME // SLA"
            accent="#0F766E"
            secondary="#2563EB"
            darkSurface={false}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </DepthPlane>
    </>
  );
}

/**
 * TechAiSceneLayers
 * Multi-layer animated 2D Technology & AI depth plane system rendered between
 * the sticky base illustration and foreground typography.
 */
export function TechAiSceneLayers({
  variant,
  scrollProgress,
  pointerX,
  pointerY,
  reducedMotion,
}: TechAiSceneLayersProps) {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');

  // Unconditional scroll & pointer transforms for all 3 depth planes (Rules of Hooks safe)
  const yBack = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [14, -22]);
  const scaleBack = useTransform(scrollProgress, [0, 1], reducedMotion ? [1, 1] : [0.985, 1.035]);
  const pxBack = useTransform(pointerX, [-1, 1], reducedMotion ? [0, 0] : [8, -8]);
  const pyBack = useTransform(pointerY, [-1, 1], reducedMotion ? [0, 0] : [6, -6]);

  const xMid = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-12, 16]);
  const yMid = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [34, -52]);
  const pxMid = useTransform(pointerX, [-1, 1], reducedMotion ? [0, 0] : [18, -18]);
  const pyMid = useTransform(pointerY, [-1, 1], reducedMotion ? [0, 0] : [12, -12]);

  const xFore = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [18, -24]);
  const yFore = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [58, -84]);
  const pxFore = useTransform(pointerX, [-1, 1], reducedMotion ? [0, 0] : [-24, 24]);
  const pyFore = useTransform(pointerY, [-1, 1], reducedMotion ? [0, 0] : [-16, 16]);

  // Diagonal scroll paths for floating satellites / drone nodes / coordinates
  const diagRightX = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [36, -48]);
  const diagRightY = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [28, -56]);
  const diagLeftX = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-32, 44]);
  const diagLeftY = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [34, -44]);

  // Horizontal + vertical chip drift for Observatory neural telemetry chips
  const chipSlideLeft = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [42, -52]);
  const chipSlideRight = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-44, 52]);

  // Staggered vertical drift speeds for Courtyard exploded UI / API / DB isometric planes
  const planeY1 = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [22, -56]);
  const planeY2 = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [10, -24]);
  const planeY3 = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-4, 14]);
  const crestY = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [80, -140]);
  const crestX = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-24, 34]);

  const metrics: MotionPlaneMetrics = {
    yBack,
    scaleBack,
    pxBack,
    pyBack,
    xMid,
    yMid,
    pxMid,
    pyMid,
    xFore,
    yFore,
    pxFore,
    pyFore,
    diagRightX,
    diagRightY,
    diagLeftX,
    diagLeftY,
    chipSlideLeft,
    chipSlideRight,
    planeY1,
    planeY2,
    planeY3,
    crestY,
    crestX,
  };

  return (
    <div
      aria-hidden="true"
      data-testid={`tech-ai-layers-${variant}`}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {variant === 'daylight' ? (
        <DaylightCloudAiLayers uid={uid} m={metrics} reducedMotion={reducedMotion} />
      ) : null}
      {variant === 'gallery' ? (
        <GalleryCyberDefenseLayers uid={uid} m={metrics} reducedMotion={reducedMotion} />
      ) : null}
      {variant === 'observatory' ? (
        <ObservatoryNeuralLayers uid={uid} m={metrics} reducedMotion={reducedMotion} />
      ) : null}
      {variant === 'courtyard' ? (
        <CourtyardFullstackLayers uid={uid} m={metrics} reducedMotion={reducedMotion} />
      ) : null}
      {variant === 'alabaster' ? (
        <AlabasterChessboardLayers uid={uid} m={metrics} reducedMotion={reducedMotion} />
      ) : null}
    </div>
  );
}

/**
 * Foreground Margin Parallax 2D Entities (glides over outer section rims at high parallax speed).
 */
export function TechAiForegroundParallax({
  variant,
  scrollProgress,
  reducedMotion,
}: {
  variant: TechAiSceneVariant;
  scrollProgress: MotionValue<number>;
  reducedMotion: boolean;
}) {
  const fastY = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [80, -140]);
  const counterX = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-26, 36]);
  const reverseY = useTransform(scrollProgress, [0, 1], reducedMotion ? [0, 0] : [-42, 72]);
  const isDark = variant === 'gallery' || variant === 'observatory';
  const stroke = isDark ? '#5EEAD4' : '#0F766E';
  const accent = isDark ? '#A78BFA' : '#2563EB';
  const anim = (cls: string) => (reducedMotion ? '' : cls);

  return (
    <div
      aria-hidden="true"
      data-testid={`tech-ai-foreground-${variant}`}
      className="pointer-events-none absolute inset-0 z-25 hidden overflow-hidden select-none lg:block"
    >
      {/* Top-Right Rim Orbiting Quantum Diamond Shard */}
      <motion.div
        style={reducedMotion ? undefined : { y: fastY, x: counterX }}
        className="absolute top-[14%] right-3 opacity-75 will-change-transform xl:right-6"
      >
        <div
          className={`h-16 w-16 ${anim('ai-orbit-spin')}`}
          style={cssVars({ '--ai-duration': '26s' })}
        >
          <svg viewBox="0 0 64 64" fill="none" className="h-full w-full">
            <polygon points="32,4 60,32 32,60 4,32" stroke={stroke} strokeOpacity="0.6" strokeWidth="1.3" />
            <circle cx="32" cy="32" r="14" stroke={accent} strokeOpacity="0.55" strokeDasharray="3 3" />
            <circle cx="32" cy="4" r="2.8" fill={stroke} />
          </svg>
        </div>
      </motion.div>

      {/* Bottom-Left Rim Rising Neural Telemetry Bracket */}
      <motion.div
        style={reducedMotion ? undefined : { y: reverseY, x: counterX }}
        className="absolute bottom-[12%] left-3 opacity-70 will-change-transform xl:left-6"
      >
        <div
          className={`flex items-center gap-2 ${anim('ai-float-slow')}`}
          style={cssVars({ '--float-y': '-10px', '--ai-duration': '7.4s' })}
        >
          <svg viewBox="0 0 42 42" fill="none" className="size-9">
            <rect x="7" y="7" width="28" height="28" rx="7" stroke={accent} strokeOpacity="0.6" strokeWidth="1.4" />
            <circle cx="21" cy="21" r="4" fill={stroke} />
          </svg>
        </div>
      </motion.div>
    </div>
  );
}

export default TechAiSceneLayers;
