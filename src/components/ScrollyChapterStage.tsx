import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { KineticScrollTitle, type KineticTitleVariant } from './KineticText';
import { TechAiForegroundParallax, TechAiSceneLayers } from './TechAiSceneLayers';

export type ScrollyPaletteVariant =
  | 'daylight'
  | 'gallery'
  | 'observatory'
  | 'courtyard'
  | 'alabaster';

export interface ScrollyChapterStageProps {
  id: string;
  as?: 'section' | 'footer';
  chapterLabel?: string;
  displayTitle: string;
  subtitle?: string;
  artSrc: string;
  artAlt: string;
  paletteVariant: ScrollyPaletteVariant;
  sketchLinesSvg?: ReactNode;
  scrollHeightClass?: string;
  headingLevel?: 'h1' | 'h2';
  titleVariant?: KineticTitleVariant;
  compactTitleStage?: boolean;
  topSlot?: ReactNode;
  titleFooterSlot?: ReactNode;
  bottomSlot?: ReactNode;
  topTornFill?: string;
  bottomTornFill?: string;
  hideTopTornEdge?: boolean;
  hideBottomTornEdge?: boolean;
  className?: string;
  children: ReactNode;
}

interface PaletteConfig {
  isDark: boolean;
  sectionBg: string;
  fallbackGradient: string;
  atmosphericScrim: string;
  auroraGradient: string;
  titleZoneScrim: string;
  blueprintTintBg: string;
  wirePrimary: string;
  wireSecondary: string;
  openStageClass: string;
  headingColorClass: string;
  subtitleColorClass: string;
  accentBadge: string;
  imgOpacity: string;
}

const PALETTE_CONFIGS: Record<ScrollyPaletteVariant, PaletteConfig> = {
  daylight: {
    isDark: false,
    sectionBg: 'bg-[#EEF5FC]',
    fallbackGradient:
      'radial-gradient(circle at 22% 18%, #F8FAFC 0%, #CBE4FA 42%, #7CB7EB 100%)',
    atmosphericScrim:
      'linear-gradient(180deg, rgba(246,247,251,0.44) 0%, rgba(246,247,251,0.18) 48%, rgba(226,240,253,0.28) 100%)',
    auroraGradient:
      'radial-gradient(60% 48% at 24% 24%, rgba(56,189,248,0.22) 0%, transparent 70%), radial-gradient(52% 44% at 78% 68%, rgba(45,212,191,0.16) 0%, transparent 72%)',
    titleZoneScrim:
      'radial-gradient(ellipse 78% 62% at 24% 22%, rgba(255,255,255,0.78) 0%, rgba(248,250,252,0.42) 55%, transparent 90%)',
    blueprintTintBg: 'rgba(224, 242, 254, 0.22)',
    wirePrimary: '#0F766E',
    wireSecondary: '#0284C7',
    openStageClass: 'scrolly-open-stage-light',
    headingColorClass: 'text-[#020617] scrolly-direct-light',
    subtitleColorClass: 'text-[#0F172A] scrolly-direct-light font-semibold',
    accentBadge: 'border-teal-800/35 bg-white/75 text-[#0B4F4A] shadow-xs backdrop-blur-md',
    imgOpacity: 'opacity-90',
  },
  gallery: {
    isDark: true,
    sectionBg: 'bg-[#0F1926]',
    fallbackGradient:
      'radial-gradient(circle at 50% 30%, #24384E 0%, #131F2E 58%, #09101A 100%)',
    atmosphericScrim:
      'linear-gradient(180deg, rgba(6,12,24,0.62) 0%, rgba(8,15,30,0.42) 50%, rgba(5,10,20,0.68) 100%)',
    auroraGradient:
      'radial-gradient(56% 46% at 74% 28%, rgba(45,212,191,0.18) 0%, transparent 72%), radial-gradient(52% 46% at 22% 72%, rgba(59,130,246,0.16) 0%, transparent 72%)',
    titleZoneScrim:
      'linear-gradient(110deg, rgba(4,9,20,0.88) 0%, rgba(6,13,28,0.72) 48%, rgba(8,16,32,0.18) 80%, transparent 100%)',
    blueprintTintBg: 'rgba(6, 12, 28, 0.52)',
    wirePrimary: '#2DD4BF',
    wireSecondary: '#60A5FA',
    openStageClass: 'scrolly-open-stage-dark',
    headingColorClass: 'text-[#FFFFFF] scrolly-direct-dark',
    subtitleColorClass: 'text-[#F1F5F9] scrolly-direct-dark',
    accentBadge: 'border-teal-300/60 bg-slate-950/75 text-teal-200 shadow-sm backdrop-blur-md',
    imgOpacity: 'opacity-85',
  },
  observatory: {
    isDark: true,
    sectionBg: 'bg-[#101528]',
    fallbackGradient:
      'radial-gradient(circle at 52% 24%, #252B52 0%, #131932 56%, #090D1C 100%)',
    atmosphericScrim:
      'linear-gradient(180deg, rgba(7,11,28,0.62) 0%, rgba(10,14,34,0.42) 52%, rgba(6,9,22,0.68) 100%)',
    auroraGradient:
      'radial-gradient(56% 46% at 70% 24%, rgba(167,139,250,0.20) 0%, transparent 72%), radial-gradient(52% 46% at 26% 70%, rgba(52,211,153,0.16) 0%, transparent 72%)',
    titleZoneScrim:
      'linear-gradient(110deg, rgba(5,8,24,0.88) 0%, rgba(8,12,32,0.72) 48%, rgba(9,13,34,0.18) 80%, transparent 100%)',
    blueprintTintBg: 'rgba(9, 11, 30, 0.52)',
    wirePrimary: '#A78BFA',
    wireSecondary: '#34D399',
    openStageClass: 'scrolly-open-stage-dark',
    headingColorClass: 'text-[#FFFFFF] scrolly-direct-dark',
    subtitleColorClass: 'text-[#F1F5F9] scrolly-direct-dark',
    accentBadge: 'border-indigo-300/60 bg-slate-950/75 text-indigo-100 shadow-sm backdrop-blur-md',
    imgOpacity: 'opacity-85',
  },
  courtyard: {
    isDark: false,
    sectionBg: 'bg-[#F5EFE2]',
    fallbackGradient:
      'radial-gradient(circle at 48% 28%, #FFFBF2 0%, #F1DEC1 54%, #D9C3A3 100%)',
    atmosphericScrim:
      'linear-gradient(180deg, rgba(250,246,238,0.46) 0%, rgba(248,245,238,0.20) 48%, rgba(245,239,226,0.32) 100%)',
    auroraGradient:
      'radial-gradient(56% 46% at 76% 26%, rgba(251,191,36,0.18) 0%, transparent 70%), radial-gradient(50% 44% at 22% 72%, rgba(56,189,248,0.14) 0%, transparent 72%)',
    titleZoneScrim:
      'radial-gradient(ellipse 78% 62% at 24% 22%, rgba(255,251,242,0.80) 0%, rgba(255,251,242,0.44) 55%, transparent 90%)',
    blueprintTintBg: 'rgba(254, 249, 239, 0.22)',
    wirePrimary: '#0369A1',
    wireSecondary: '#B45309',
    openStageClass: 'scrolly-open-stage-light',
    headingColorClass: 'text-[#020617] scrolly-direct-light',
    subtitleColorClass: 'text-[#0F172A] scrolly-direct-light font-semibold',
    accentBadge: 'border-amber-900/30 bg-white/75 text-[#451A03] shadow-xs backdrop-blur-md',
    imgOpacity: 'opacity-90',
  },
  alabaster: {
    isDark: false,
    sectionBg: 'bg-[#F8FAFC]',
    fallbackGradient:
      'radial-gradient(circle at 50% 25%, #FFFFFF 0%, #F1F5F9 58%, #E2E8F0 100%)',
    atmosphericScrim:
      'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(248,250,252,0.10) 55%, rgba(246,247,251,0.36) 100%)',
    auroraGradient:
      'radial-gradient(54% 46% at 78% 26%, rgba(15,118,110,0.12) 0%, transparent 72%), radial-gradient(48% 44% at 22% 74%, rgba(37,99,235,0.10) 0%, transparent 72%)',
    titleZoneScrim:
      'radial-gradient(ellipse 74% 58% at 22% 20%, rgba(248,250,252,0.58) 0%, rgba(248,250,252,0.24) 55%, transparent 88%)',
    blueprintTintBg: 'rgba(241, 245, 249, 0.24)',
    wirePrimary: '#0F766E',
    wireSecondary: '#2563EB',
    openStageClass: 'scrolly-open-stage-light',
    headingColorClass: 'text-[#0B1324] scrolly-direct-light',
    subtitleColorClass: 'text-[#1E293B] scrolly-direct-light',
    accentBadge: 'border-teal-800/25 bg-white/32 text-[#0B4F4A] backdrop-blur-sm',
    imgOpacity: 'opacity-92',
  },
};

function DefaultEtchedSketch({
  variant,
  primary,
  secondary,
}: {
  variant: ScrollyPaletteVariant;
  primary: string;
  secondary: string;
}) {
  if (variant === 'daylight') {
    return (
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="circuit-glow h-full w-full"
        aria-hidden="true"
      >
        {/* Outer perspective blueprint coordinate frame */}
        <path
          d="M 56 84 H 140 M 56 84 V 168 M 1384 84 H 1300 M 1384 84 V 168 M 56 816 H 140 M 56 816 V 732 M 1384 816 H 1300 M 1384 816 V 732"
          stroke="#E2E8F0"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        {/* Sweeping architectural ribbon spline echoing ch1-core */}
        <path
          d="M -40 430 C 260 660, 560 580, 860 390 C 1100 240, 1290 210, 1480 310"
          stroke={primary}
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <path
          d="M -40 475 C 290 695, 590 610, 890 420 C 1125 275, 1305 250, 1480 355"
          stroke={secondary}
          strokeOpacity="0.72"
          strokeWidth="1.25"
        />
        {/* Etched isometric server tower contours on right */}
        <g stroke="#F8FAFC" strokeOpacity="0.78" strokeWidth="1.4">
          <rect x="975" y="540" width="110" height="330" rx="4" />
          <line x1="1030" y1="540" x2="1030" y2="870" strokeDasharray="4 4" />
          <rect x="1125" y="595" width="96" height="275" rx="4" />
          <rect x="850" y="655" width="88" height="215" rx="4" />
          <rect x="745" y="715" width="76" height="155" rx="4" />
        </g>
        {/* Circuit junction nodes */}
        <circle cx="860" cy="390" r="5" fill={primary} />
        <circle cx="860" cy="390" r="14" stroke={primary} strokeOpacity="0.45" />
        <circle cx="490" cy="566" r="4" fill={secondary} />
        <circle cx="1140" cy="272" r="4.5" fill={primary} />
      </svg>
    );
  }

  if (variant === 'gallery') {
    return (
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="circuit-glow h-full w-full"
        aria-hidden="true"
      >
        {/* Dual rack elevation blueprints */}
        <g stroke="#E2E8F0" strokeOpacity="0.58" strokeWidth="1.25">
          <rect x="135" y="160" width="380" height="580" rx="8" strokeDasharray="6 6" />
          <rect x="925" y="160" width="380" height="580" rx="8" strokeDasharray="6 6" />
          <line x1="135" y1="280" x2="515" y2="280" />
          <line x1="135" y1="450" x2="515" y2="450" />
          <line x1="135" y1="610" x2="515" y2="610" />
          <line x1="925" y1="280" x2="1305" y2="280" />
          <line x1="925" y1="450" x2="1305" y2="450" />
          <line x1="925" y1="610" x2="1305" y2="610" />
        </g>
        {/* Central VRRP / Kernel Shield Wireframe */}
        <path
          d="M 720 190 L 850 250 V 440 C 850 565, 795 655, 720 710 C 645 655, 590 565, 590 440 V 250 Z"
          stroke={primary}
          strokeWidth="2"
        />
        <circle cx="720" cy="445" r="96" stroke={secondary} strokeOpacity="0.7" strokeDasharray="4 6" />
        <path d="M 325 450 H 590 M 850 450 H 1115" stroke={primary} strokeWidth="1.75" />
        <circle cx="590" cy="450" r="4.5" fill={primary} />
        <circle cx="850" cy="450" r="4.5" fill={secondary} />
      </svg>
    );
  }

  if (variant === 'observatory') {
    return (
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="circuit-glow h-full w-full"
        aria-hidden="true"
      >
        {/* Celestial Dome Arch & Armillary Wireframe */}
        <path
          d="M 380 410 A 340 340 0 0 1 1060 410"
          stroke="#E2E8F0"
          strokeOpacity="0.62"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <circle cx="210" cy="650" r="195" stroke={primary} strokeOpacity="0.72" strokeWidth="1.5" />
        <circle cx="210" cy="650" r="135" stroke={secondary} strokeOpacity="0.65" strokeDasharray="4 5" />
        <circle cx="1235" cy="650" r="205" stroke={secondary} strokeOpacity="0.72" strokeWidth="1.5" />
        <circle cx="1235" cy="650" r="145" stroke={primary} strokeOpacity="0.65" strokeDasharray="4 5" />
        {/* Constellation RCA triangulation */}
        <path
          d="M 420 260 L 660 350 L 820 220 L 1040 340 L 720 510 L 420 260"
          stroke={secondary}
          strokeOpacity="0.82"
          strokeWidth="1.35"
        />
        <circle cx="660" cy="350" r="4.5" fill={primary} />
        <circle cx="820" cy="220" r="4.5" fill={secondary} />
        <circle cx="720" cy="510" r="5" fill={primary} />
      </svg>
    );
  }

  if (variant === 'courtyard') {
    return (
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="circuit-glow h-full w-full"
        aria-hidden="true"
      >
        {/* Colonnade Arch Blueprint Wireframes */}
        <g stroke="#F8FAFC" strokeOpacity="0.74" strokeWidth="1.4">
          <path d="M 140 840 V 350 A 190 190 0 0 1 520 350 V 840" strokeDasharray="6 5" />
          <path d="M 520 840 V 320 A 200 200 0 0 1 920 320 V 840" />
          <path d="M 920 840 V 350 A 190 190 0 0 1 1300 350 V 840" strokeDasharray="6 5" />
        </g>
        {/* Floating UI Frame Construction Lines */}
        <rect
          x="390"
          y="255"
          width="660"
          height="380"
          rx="16"
          stroke={primary}
          strokeWidth="1.75"
        />
        <rect
          x="450"
          y="310"
          width="340"
          height="220"
          rx="10"
          stroke={secondary}
          strokeOpacity="0.85"
          strokeDasharray="5 5"
        />
        <path d="M 180 635 H 1260" stroke={primary} strokeOpacity="0.55" strokeWidth="1.2" />
      </svg>
    );
  }

  // alabaster
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <circle
        cx="720"
        cy="450"
        r="340"
        stroke={primary}
        strokeOpacity="0.28"
        strokeWidth="1.25"
        strokeDasharray="6 8"
      />
      <circle
        cx="720"
        cy="450"
        r="210"
        stroke={secondary}
        strokeOpacity="0.24"
        strokeWidth="1.25"
      />
      <line x1="120" y1="450" x2="1320" y2="450" stroke={primary} strokeOpacity="0.2" strokeDasharray="3 7" />
      <line x1="720" y1="80" x2="720" y2="820" stroke={secondary} strokeOpacity="0.2" strokeDasharray="3 7" />
    </svg>
  );
}

export interface ScrollyParallaxLaneProps {
  children: ReactNode;
  depth?: 1 | 2 | 3;
  className?: string;
}

/**
 * Multi-depth floating column lane for Layer 3 UI cards rising cleanly
 * through ScrollyChapterStage on continuous scroll.
 */
export function ScrollyParallaxLane({
  children,
  depth = 1,
  className = '',
}: ScrollyParallaxLaneProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const laneRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: laneRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 115,
    damping: 26,
    mass: 0.35,
  });

  const travel = depth === 3 ? 42 : depth === 2 ? 28 : 14;
  const y = useTransform(
    smoothProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [travel, -Math.round(travel * 0.65)],
  );

  return (
    <motion.div
      ref={laneRef}
      style={prefersReducedMotion ? undefined : { y }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * ScrollyChapterStage
 * 5-Layer 2D Multi-Layer Scrollytelling Engine:
 * - Layer 0: Sticky 100dvh 2D artwork + smooth scroll dolly (1.0 -> 1.12) + pointer parallax
 * - Layer 1: Etched architectural blueprint wireframe overlay cross-fading in across 0.25..0.75 scroll
 * - Layer 2: Display title & concise subtitle glued over the sticky stage with contrast-safe frosted plaque
 * - Layer 3: Floating 2D UI cards rising smoothly upward on scroll
 * - Layer 4: Organic torn-wave SVG top & bottom chapter horizon wipe edges
 */
export function ScrollyChapterStage({
  id,
  as = 'section',
  chapterLabel,
  displayTitle,
  subtitle,
  artSrc,
  artAlt,
  paletteVariant,
  sketchLinesSvg,
  scrollHeightClass = 'min-h-[150dvh]',
  headingLevel = 'h2',
  titleVariant = 'editorial-glide',
  compactTitleStage = false,
  topSlot,
  titleFooterSlot,
  bottomSlot,
  className = '',
  children,
}: ScrollyChapterStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingId = `${id}-heading`;
  const uid = useId();

  const [failedArtSrc, setFailedArtSrc] = useState<string | null>(null);
  const showArtImage = failedArtSrc !== artSrc;

  const palette = PALETTE_CONFIGS[paletteVariant];

  // Pointer parallax normalized [-1, 1]
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const smoothPointerX = useSpring(rawPointerX, {
    stiffness: 95,
    damping: 22,
    mass: 0.45,
  });
  const smoothPointerY = useSpring(rawPointerY, {
    stiffness: 95,
    damping: 22,
    mass: 0.45,
  });

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || event.pointerType !== 'mouse') {
      return;
    }
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    rawPointerX.set(nx);
    rawPointerY.set(ny);
  };

  const handlePointerLeave = () => {
    rawPointerX.set(0);
    rawPointerY.set(0);
  };

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: compactTitleStage ? ['start start', 'end start'] : ['start end', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.32,
    restDelta: 0.001,
  });

  // Layer 0: Dolly zoom 1.0 -> 1.14 + vertical scroll pan + smooth pointer parallax
  const artScale = useTransform(
    smoothScroll,
    [0, 0.5, 1],
    prefersReducedMotion ? [1, 1, 1] : [1.0, 1.07, 1.14],
  );
  const artScrollY = useTransform(
    smoothScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [14, -22],
  );
  const artPointerX = useTransform(
    smoothPointerX,
    [-1, 1],
    prefersReducedMotion ? [0, 0] : [14, -14],
  );
  const artPointerY = useTransform(
    smoothPointerY,
    [-1, 1],
    prefersReducedMotion ? [0, 0] : [10, -10],
  );

  // Layer 1: Etched Wireframe cross-fade (peaks cleanly inside 0.25..0.75)
  const wireframeOpacity = useTransform(
    smoothScroll,
    compactTitleStage ? [0.18, 0.34, 0.72, 0.9] : [0.14, 0.3, 0.72, 0.88],
    prefersReducedMotion ? [0.22, 0.22, 0.22, 0.22] : [0.08, 0.72, 0.72, 0.14],
  );
  const blueprintTintOpacity = useTransform(
    smoothScroll,
    compactTitleStage ? [0.2, 0.36, 0.7, 0.88] : [0.16, 0.32, 0.7, 0.86],
    prefersReducedMotion ? [0.16, 0.16, 0.16, 0.16] : [0.0, 0.65, 0.65, 0.08],
  );
  const wireframeScale = useTransform(
    smoothScroll,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [0.97, 1.04],
  );
  const wireframePointerX = useTransform(
    smoothPointerX,
    [-1, 1],
    prefersReducedMotion ? [0, 0] : [-7, 7],
  );
  const wireframePointerY = useTransform(
    smoothPointerY,
    [-1, 1],
    prefersReducedMotion ? [0, 0] : [-5, 5],
  );

  // Layer 2: GPU-only 3D Perspective Scroll Tilt + Scale (no CSS blur rasterization!)
  const titleY = useTransform(
    smoothScroll,
    compactTitleStage ? [0, 0.65, 1] : [0.05, 0.28, 0.75, 0.95],
    prefersReducedMotion
      ? compactTitleStage
        ? [0, 0, 0]
        : [0, 0, 0, 0]
      : compactTitleStage
        ? [0, -10, -26]
        : [22, 0, 0, -18],
  );
  const titleScale = useTransform(
    smoothScroll,
    compactTitleStage ? [0, 0.65, 1] : [0.05, 0.28, 0.75, 0.95],
    prefersReducedMotion
      ? compactTitleStage
        ? [1, 1, 1]
        : [1, 1, 1, 1]
      : compactTitleStage
        ? [1, 0.99, 0.95]
        : [0.95, 1, 1, 0.95],
  );
  const titleRotateX = useTransform(
    smoothScroll,
    compactTitleStage ? [0, 0.65, 1] : [0.04, 0.25, 0.78, 0.96],
    prefersReducedMotion
      ? compactTitleStage
        ? [0, 0, 0]
        : [0, 0, 0, 0]
      : compactTitleStage
        ? [0, 2, 7]
        : [-8, 0, 0, 7],
  );

  // Layer 3: Floating UI cards upward scroll travel
  const cardsY = useTransform(
    smoothScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : compactTitleStage ? [0, -34] : [36, -22],
  );

  const HeadingTag = headingLevel;
  const StageElement = as;

  return (
    <StageElement
      id={id}
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`scrolly-stage-section scroll-mt-16 ${palette.sectionBg} ${prefersReducedMotion ? 'min-h-fit' : scrollHeightClass
        } ${className}`.trim()}
    >
      {/* LAYER 0 + LAYER 1: Sticky Full-Viewport 2D World + Moving Aurora + Tech/AI Vector Art Layers */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <div
          className={
            prefersReducedMotion
              ? 'relative h-full w-full overflow-hidden'
              : 'sticky top-0 h-dvh w-full overflow-hidden'
          }
        >
          {/* Layer 0: Fallback Painterly Gradient + Dolly-Zoomed, Panning & Pointer-Parallax 2D Artwork */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ background: palette.fallbackGradient }}
          />

          {showArtImage ? (
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                    scale: artScale,
                    y: artScrollY,
                  }
              }
              className="absolute -inset-8 will-change-transform"
            >
              <motion.div
                style={
                  prefersReducedMotion
                    ? undefined
                    : {
                      x: artPointerX,
                      y: artPointerY,
                    }
                }
                className="h-full w-full will-change-transform"
              >
                <motion.div
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                        x: [-7, 7, -7],
                        y: [-5, 5, -5],
                      }
                  }
                  transition={{
                    duration: 42,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="h-full w-full will-change-transform"
                >
                  <img
                    src={artSrc}
                    alt={artAlt}
                    width={1440}
                    height={900}
                    loading="eager"
                    fetchPriority={headingLevel === 'h1' ? 'high' : 'auto'}
                    decoding="async"
                    onError={() => setFailedArtSrc(artSrc)}
                    className={`h-full w-full object-cover object-center ${palette.imgOpacity}`}
                  />
                </motion.div>
              </motion.div>
            </motion.div>
          ) : null}

          {/* Painterly Soft Contrast Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ background: palette.atmosphericScrim }}
          />

          {/* Subtle Moving Aurora / Light Wash (GPU transform & opacity only) */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : {
                  x: [-16, 16, -16],
                  y: [-10, 10, -10],
                  opacity: [0.58, 0.9, 0.58],
                }
            }
            transition={{
              duration: 28,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute -inset-6 will-change-transform"
            style={{ background: palette.auroraGradient }}
          />

          {/* Layer 1: Etched Blueprint Wireframe Overlay */}
          <motion.div
            aria-hidden="true"
            data-testid={`etched-wireframe-${id}`}
            style={{ opacity: blueprintTintOpacity, backgroundColor: palette.blueprintTintBg }}
            className="scrolly-etched-mesh absolute inset-0"
          />

          <motion.div
            aria-hidden="true"
            style={
              prefersReducedMotion
                ? { opacity: wireframeOpacity }
                : {
                  opacity: wireframeOpacity,
                  scale: wireframeScale,
                  x: wireframePointerX,
                  y: wireframePointerY,
                }
            }
            className="absolute -inset-3 will-change-transform"
          >
            {sketchLinesSvg ?? (
              <DefaultEtchedSketch
                key={uid}
                variant={paletteVariant}
                primary={palette.wirePrimary}
                secondary={palette.wireSecondary}
              />
            )}
          </motion.div>

          {/* Animated Multi-Layer 2D Technology & AI Vector Illustrations */}
          <TechAiSceneLayers
            variant={paletteVariant}
            scrollProgress={smoothScroll}
            pointerX={smoothPointerX}
            pointerY={smoothPointerY}
            reducedMotion={prefersReducedMotion}
          />

          {/* Borderless Top-Left Feathered Readability Scrim for Direct-on-Background Text */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: palette.titleZoneScrim }}
          />
        </div>
      </div>

      {/* LAYER 4: Foreground Rim Shards */}
      <TechAiForegroundParallax
        variant={paletteVariant}
        scrollProgress={smoothScroll}
        reducedMotion={prefersReducedMotion}
      />

      {/* FOREGROUND EDITORIAL STAGE (Layer 2 Direct Typography + Layer 3 Floating UI) */}
      <div
        className={`relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${compactTitleStage ? 'pt-8 sm:pt-11' : 'pt-16 sm:pt-20'
          }`}
      >
        {/* LAYER 2: Direct-on-Background Typography (Zero Opaque White Slab) */}
        <div
          className={
            compactTitleStage || prefersReducedMotion
              ? 'relative z-20'
              : 'relative z-20 md:min-h-[25dvh]'
          }
        >
          <div
            className={
              compactTitleStage || prefersReducedMotion
                ? 'relative'
                : 'scrolly-pinned-layer md:sticky md:top-20'
            }
          >
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                    y: titleY,
                    scale: titleScale,
                    rotateX: titleRotateX,
                    transformPerspective: 1200,
                    transformOrigin: 'center top',
                  }
              }
              className="space-y-3 will-change-transform"
            >
              {topSlot ? <div>{topSlot}</div> : null}

              <div className={`${palette.openStageClass} max-w-3xl rounded-3xl px-6 py-5 sm:px-8 sm:py-6`}>
                {chapterLabel ? (
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-0.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase ${palette.accentBadge}`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-current"
                    />
                    <span>{chapterLabel}</span>
                  </span>
                ) : null}

                <HeadingTag
                  id={headingId}
                  className={`mt-2.5 text-balance font-extrabold tracking-tight ${palette.headingColorClass} ${headingLevel === 'h1'
                      ? 'text-[clamp(2.25rem,1.45rem+3vw,3.75rem)] leading-[1.08]'
                      : 'text-[clamp(1.85rem,1.3rem+2.2vw,3rem)] leading-[1.12]'
                    }`}
                >
                  <KineticScrollTitle text={displayTitle} variant={titleVariant} />
                </HeadingTag>

                {subtitle ? (
                  <motion.p
                    initial={prefersReducedMotion ? false : { opacity: 0.35, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 1.05, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className={`mt-2 max-w-[58ch] text-pretty text-sm font-medium leading-relaxed sm:text-base ${palette.subtitleColorClass}`}
                  >
                    {subtitle}
                  </motion.p>
                ) : null}

                {titleFooterSlot ? (
                  <div
                    className={`mt-3.5 ${palette.isDark ? 'text-[#E2E8F0]' : 'text-[#1E293B]'
                      }`}
                  >
                    {titleFooterSlot}
                  </div>
                ) : null}
              </div>
            </motion.div>
          </div>
        </div>

        {/* LAYER 3: Floating 2D UI Elements Rising Smoothly Through the Scene */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: cardsY }}
          className={`relative z-30 ${compactTitleStage ? 'mt-5 pb-14 sm:mt-6 sm:pb-20' : 'mt-8 pb-20 sm:mt-10 sm:pb-28'
            }`}
        >
          {children}
          {bottomSlot ? <div className="mt-6">{bottomSlot}</div> : null}
        </motion.div>
      </div>
    </StageElement>
  );
}

export default ScrollyChapterStage;
