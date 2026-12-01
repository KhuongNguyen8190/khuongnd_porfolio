import {
  Award,
  Compass,
  Crown,
  Gamepad2,
  GraduationCap,
  Layers,
  Trophy,
} from 'lucide-react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useRef } from 'react'
import { usePreferences } from '../context/PreferencesContext'
import { CERTIFICATES, EDUCATION_LIST, HOBBIES_LIST } from '../data/cvData'
import type { HobbyItem } from '../types/portfolio'
import { OriginBlueprintArt, SpotlightTiltCard } from './TechLayerArt'

const HOBBY_ICONS: Record<HobbyItem['icon'], typeof Crown> = {
  chess: Crown,
  soccer: Trophy,
  gamepad: Gamepad2,
}

const HOBBY_ACCENTS: Record<HobbyItem['icon'], string> = {
  chess:
    'from-teal-500/20 to-sky-500/20 text-[var(--color-accent)] border-[var(--color-accent)]/30',
  soccer:
    'from-amber-500/20 to-orange-500/20 text-[var(--color-signal)] border-[var(--color-signal)]/30',
  gamepad:
    'from-sky-500/20 to-indigo-500/20 text-[var(--color-accent-secondary)] border-[var(--color-accent-secondary)]/30',
}

function EducationLayerArt({ eduId }: { eduId: string }) {
  const isFpt = eduId === 'fpt-polytechnic'

  if (isFpt) {
    return (
      <div
        aria-hidden="true"
        className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface-elevated)_88%,transparent)] p-2.5"
      >
        <svg viewBox="0 0 420 88" fill="none" className="h-20 w-full">
          {/* Layer 1: Blueprint grid lines */}
          <g opacity="0.22" stroke="var(--color-ink-muted)" strokeWidth="0.75">
            <line x1="0" y1="22" x2="420" y2="22" strokeDasharray="3 5" />
            <line x1="0" y1="66" x2="420" y2="66" strokeDasharray="3 5" />
            <line x1="140" y1="0" x2="140" y2="88" strokeDasharray="3 5" />
            <line x1="280" y1="0" x2="280" y2="88" strokeDasharray="3 5" />
          </g>

          {/* Circuit trace connecting Software App -> Linux HA -> GPA */}
          <path
            d="M118 44 H162 M268 44 H308"
            stroke="var(--color-accent)"
            strokeWidth="1.75"
          />
          <circle cx="140" cy="44" r="3" fill="var(--color-accent)" />
          <circle cx="288" cy="44" r="3" fill="var(--color-accent-secondary)" />

          {/* Plate 1: Full-Stack Core */}
          <g transform="translate(10, 14)">
            <rect
              x="3"
              y="3"
              width="108"
              height="60"
              rx="9"
              fill="var(--color-accent)"
              fillOpacity="0.12"
            />
            <rect
              width="108"
              height="60"
              rx="9"
              fill="var(--color-surface)"
              stroke="var(--color-accent)"
              strokeWidth="1.25"
            />
            <text
              x="10"
              y="21"
              fill="var(--color-accent)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              SOFTWARE APP
            </text>
            <text
              x="10"
              y="36"
              fill="var(--color-ink)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="600"
            >
              Java · PHP · JS
            </text>
            <text
              x="10"
              y="50"
              fill="var(--color-ink-muted)"
              fontSize="7.5"
              fontFamily="monospace"
            >
              Spring · Laravel
            </text>
          </g>

          {/* Plate 2: Linux HA & Full-Stack Labs */}
          <g transform="translate(162, 14)">
            <rect
              x="3"
              y="3"
              width="106"
              height="60"
              rx="9"
              fill="var(--color-accent-secondary)"
              fillOpacity="0.12"
            />
            <rect
              width="106"
              height="60"
              rx="9"
              fill="var(--color-surface)"
              stroke="var(--color-accent-secondary)"
              strokeWidth="1.25"
            />
            <text
              x="10"
              y="21"
              fill="var(--color-accent-secondary)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              NET & FULLSTACK
            </text>
            <text
              x="10"
              y="36"
              fill="var(--color-ink)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="600"
            >
              React · Next.js
            </text>
            <text
              x="10"
              y="50"
              fill="var(--color-ink-muted)"
              fontSize="7.5"
              fontFamily="monospace"
            >
              Linux HA &amp; WAF
            </text>
          </g>

          {/* Plate 3: Verified GPA */}
          <g transform="translate(308, 14)">
            <rect
              x="3"
              y="3"
              width="102"
              height="60"
              rx="9"
              fill="var(--color-signal)"
              fillOpacity="0.12"
            />
            <rect
              width="102"
              height="60"
              rx="9"
              fill="var(--color-surface)"
              stroke="var(--color-signal)"
              strokeWidth="1.25"
            />
            <text
              x="10"
              y="21"
              fill="var(--color-signal)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              2021 – 2024
            </text>
            <text
              x="10"
              y="38"
              fill="var(--color-ink)"
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight="700"
            >
              GPA 8.0 / 10
            </text>
            <text
              x="10"
              y="51"
              fill="var(--color-ink-secondary)"
              fontSize="7.5"
              fontFamily="monospace"
            >
              STANDING: EXCELLENT
            </text>
          </g>
        </svg>
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface-elevated)_88%,transparent)] p-2.5"
    >
      <svg viewBox="0 0 420 88" fill="none" className="h-20 w-full">
        <g opacity="0.22" stroke="var(--color-ink-muted)" strokeWidth="0.75">
          <line x1="0" y1="22" x2="420" y2="22" strokeDasharray="3 5" />
          <line x1="0" y1="66" x2="420" y2="66" strokeDasharray="3 5" />
          <line x1="140" y1="0" x2="140" y2="88" strokeDasharray="3 5" />
          <line x1="280" y1="0" x2="280" y2="88" strokeDasharray="3 5" />
        </g>

        <path
          d="M118 44 H162 M268 44 H308"
          stroke="var(--color-accent-secondary)"
          strokeWidth="1.75"
        />
        <circle cx="140" cy="44" r="3" fill="var(--color-accent-secondary)" />
        <circle cx="288" cy="44" r="3" fill="var(--color-accent)" />

        {/* Plate 1: Computer Systems & Networks */}
        <g transform="translate(10, 14)">
          <rect
            x="3"
            y="3"
            width="108"
            height="60"
            rx="9"
            fill="var(--color-accent-secondary)"
            fillOpacity="0.12"
          />
          <rect
            width="108"
            height="60"
            rx="9"
            fill="var(--color-surface)"
            stroke="var(--color-accent-secondary)"
            strokeWidth="1.25"
          />
          <text
            x="10"
            y="21"
            fill="var(--color-accent-secondary)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="700"
          >
            SYSTEMS & NET
          </text>
          <text
            x="10"
            y="36"
            fill="var(--color-ink)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="600"
          >
            Distributed OS
          </text>
          <text
            x="10"
            y="50"
            fill="var(--color-ink-muted)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            TCP/IP · Cloud
          </text>
        </g>

        {/* Plate 2: DB Internals & Security */}
        <g transform="translate(162, 14)">
          <rect
            x="3"
            y="3"
            width="106"
            height="60"
            rx="9"
            fill="var(--color-accent)"
            fillOpacity="0.12"
          />
          <rect
            width="106"
            height="60"
            rx="9"
            fill="var(--color-surface)"
            stroke="var(--color-accent)"
            strokeWidth="1.25"
          />
          <text
            x="10"
            y="21"
            fill="var(--color-accent)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="700"
          >
            DATA & SECOPS
          </text>
          <text
            x="10"
            y="36"
            fill="var(--color-ink)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="600"
          >
            DB Internals
          </text>
          <text
            x="10"
            y="50"
            fill="var(--color-ink-muted)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            InfoSec · SecOps
          </text>
        </g>

        {/* Plate 3: UIT – VNU-HCM B.S. IT */}
        <g transform="translate(308, 14)">
          <rect
            x="3"
            y="3"
            width="102"
            height="60"
            rx="9"
            fill="var(--color-signal)"
            fillOpacity="0.12"
          />
          <rect
            width="102"
            height="60"
            rx="9"
            fill="var(--color-surface)"
            stroke="var(--color-signal)"
            strokeWidth="1.25"
          />
          <text
            x="10"
            y="21"
            fill="var(--color-signal)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="700"
          >
            2025 – 2027
          </text>
          <text
            x="10"
            y="38"
            fill="var(--color-ink)"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="700"
          >
            UIT – VNU-HCM
          </text>
          <text
            x="10"
            y="51"
            fill="var(--color-ink-secondary)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            B.S. INFO TECH
          </text>
        </g>
      </svg>
    </div>
  )
}

function HobbyLayerArt({ icon }: { icon: HobbyItem['icon'] }) {
  if (icon === 'chess') {
    return (
      <div
        aria-hidden="true"
        className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface-elevated)_88%,transparent)] p-2.5"
      >
        {/* 2D Layered Xiangqi / Chess Tactical Board SVG */}
        <svg viewBox="0 0 240 84" fill="none" className="h-18 w-full">
          {/* Tactical grid & palace diagonals */}
          <g stroke="var(--color-border-strong)" strokeWidth="1">
            <rect
              x="12"
              y="10"
              width="96"
              height="64"
              rx="6"
              fill="var(--color-surface)"
            />
            <line x1="36" y1="10" x2="36" y2="74" />
            <line x1="60" y1="10" x2="60" y2="74" />
            <line x1="84" y1="10" x2="84" y2="74" />
            <line x1="12" y1="31" x2="108" y2="31" />
            <line x1="12" y1="53" x2="108" y2="53" />
            <line x1="36" y1="10" x2="84" y2="53" strokeDasharray="2 2" />
            <line x1="84" y1="10" x2="36" y2="53" strokeDasharray="2 2" />
          </g>

          {/* Tactical move vector path */}
          <path
            d="M36 53 L60 31 L84 20"
            stroke="var(--color-accent)"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
          <circle
            cx="36"
            cy="53"
            r="6.5"
            fill="var(--color-surface)"
            stroke="var(--color-accent)"
            strokeWidth="1.75"
          />
          <circle
            cx="60"
            cy="31"
            r="5"
            fill="var(--color-accent-secondary)"
            fillOpacity="0.25"
            stroke="var(--color-accent-secondary)"
            strokeWidth="1.5"
          />
          <circle cx="84" cy="20" r="4.5" fill="var(--color-signal)" />

          {/* Right telemetry plate */}
          <g transform="translate(120, 14)">
            <rect
              width="108"
              height="56"
              rx="8"
              fill="var(--color-surface)"
              stroke="var(--color-border)"
            />
            <text
              x="10"
              y="19"
              fill="var(--color-accent)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              DEPTH +4 PLY
            </text>
            <text
              x="10"
              y="34"
              fill="var(--color-ink)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="600"
            >
              Risk / Trade-Off
            </text>
            <text
              x="10"
              y="47"
              fill="var(--color-ink-muted)"
              fontSize="7.2"
              fontFamily="monospace"
            >
              Calm RCA Triage
            </text>
          </g>
        </svg>
      </div>
    )
  }

  if (icon === 'soccer') {
    return (
      <div
        aria-hidden="true"
        className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface-elevated)_88%,transparent)] p-2.5"
      >
        {/* 2D Pitch Formation & Athletics Endurance Gauge SVG */}
        <svg viewBox="0 0 240 84" fill="none" className="h-18 w-full">
          {/* Pitch tactical box */}
          <g stroke="var(--color-border-strong)" strokeWidth="1">
            <rect
              x="12"
              y="10"
              width="96"
              height="64"
              rx="6"
              fill="var(--color-surface)"
            />
            <line x1="60" y1="10" x2="60" y2="74" />
            <circle cx="60" cy="42" r="12" />
          </g>
          {/* Passing triangle */}
          <path
            d="M28 54 L58 26 L90 44 Z"
            fill="var(--color-signal)"
            fillOpacity="0.14"
            stroke="var(--color-signal)"
            strokeWidth="1.5"
          />
          <circle cx="28" cy="54" r="3.5" fill="var(--color-signal)" />
          <circle cx="58" cy="26" r="3.5" fill="var(--color-accent)" />
          <circle cx="90" cy="44" r="3.5" fill="#10b981" />

          {/* Endurance gauge plate */}
          <g transform="translate(120, 14)">
            <rect
              width="108"
              height="56"
              rx="8"
              fill="var(--color-surface)"
              stroke="var(--color-border)"
            />
            <text
              x="10"
              y="19"
              fill="var(--color-signal)"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              90M ENDURANCE
            </text>
            <rect
              x="10"
              y="26"
              width="88"
              height="6"
              rx="3"
              fill="var(--color-surface-elevated)"
            />
            <rect
              x="10"
              y="26"
              width="78"
              height="6"
              rx="3"
              fill="var(--color-signal)"
            />
            <text
              x="10"
              y="46"
              fill="var(--color-ink-secondary)"
              fontSize="7.5"
              fontFamily="monospace"
            >
              Spatial Team Sync
            </text>
          </g>
        </svg>
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface-elevated)_88%,transparent)] p-2.5"
    >
      {/* 2D Game Theory Decision Matrix & GenAI Prompt Graph SVG */}
      <svg viewBox="0 0 240 84" fill="none" className="h-18 w-full">
        <rect
          x="12"
          y="10"
          width="96"
          height="64"
          rx="6"
          fill="var(--color-surface)"
          stroke="var(--color-border-strong)"
        />
        <path
          d="M28 42 L58 24 M28 42 L58 60 M58 24 L90 18 M58 24 L90 36 M58 60 L90 52 M58 60 L90 66"
          stroke="var(--color-accent-secondary)"
          strokeWidth="1.5"
        />
        <circle cx="28" cy="42" r="4" fill="var(--color-accent)" />
        <circle cx="58" cy="24" r="3.5" fill="var(--color-accent-secondary)" />
        <circle cx="58" cy="60" r="3.5" fill="var(--color-accent-secondary)" />
        <circle cx="90" cy="18" r="3" fill="#10b981" />
        <circle cx="90" cy="52" r="3" fill="var(--color-signal)" />

        <g transform="translate(120, 14)">
          <rect
            width="108"
            height="56"
            rx="8"
            fill="var(--color-surface)"
            stroke="var(--color-border)"
          />
          <text
            x="10"
            y="19"
            fill="var(--color-accent-secondary)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="700"
          >
            GAME THEORY + AI
          </text>
          <text
            x="10"
            y="34"
            fill="var(--color-ink)"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="600"
          >
            Prompt → Action
          </text>
          <text
            x="10"
            y="47"
            fill="var(--color-ink-muted)"
            fontSize="7.2"
            fontFamily="monospace"
          >
            AIOps Automation
          </text>
        </g>
      </svg>
    </div>
  )
}

export function ChapterOrigin() {
  const { lang, t, pick } = usePreferences()
  const sectionRef = useRef<HTMLElement | null>(null)
  const prefersReducedMotion = Boolean(useReducedMotion())

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  })

  const backPlateY = useTransform(
    smoothProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [28, -32]
  )
  const foreBadgeY = useTransform(
    smoothProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [14, -18]
  )

  return (
    <section
      id="origin"
      ref={sectionRef}
      tabIndex={-1}
      className="blueprint-grid relative overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-canvas)] py-16 sm:py-24"
    >
      {/* Background 2D ScrollyTelling Blueprint Layer */}
      <motion.div
        aria-hidden="true"
        style={{ y: backPlateY }}
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-30"
      >
        <svg
          viewBox="0 0 1440 680"
          fill="none"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M80 90 H420 L470 140 H980 L1030 90 H1360"
            stroke="var(--color-accent)"
            strokeWidth="1"
            strokeDasharray="5 7"
          />
          <path
            d="M120 580 H520 L570 530 H1320"
            stroke="var(--color-accent-secondary)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle cx="420" cy="90" r="3.5" fill="var(--color-accent)" />
          <circle
            cx="1030"
            cy="90"
            r="3.5"
            fill="var(--color-accent-secondary)"
          />
        </svg>
      </motion.div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Chapter heading + Floating 2D Layer Indicator */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <motion.div
            initial={{ opacity: 0.01, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-1 font-mono text-xs font-semibold tracking-wider text-[var(--color-accent)] uppercase">
              <GraduationCap aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{t.origin.chapterNum}</span>
            </span>
            <h2 className="mt-3 text-balance text-[clamp(1.75rem,1.25rem+2vw,2.5rem)] font-bold tracking-tight text-[var(--color-ink)]">
              {t.origin.title}
            </h2>
            <p className="mt-3 max-w-[60ch] text-pretty text-base leading-relaxed text-[var(--color-ink-secondary)]">
              {t.origin.subtitle}
            </p>
          </motion.div>

          {/* Parallax 2D Blueprint Status Pill */}
          <motion.div
            style={{ y: foreBadgeY }}
            className="glass-card inline-flex self-start rounded-xl px-3.5 py-2 font-mono text-xs text-[var(--color-ink-secondary)] lg:self-auto"
          >
            <div className="flex items-center gap-2">
              <Layers
                aria-hidden="true"
                className="size-4 shrink-0 text-[var(--color-accent)]"
              />
              <span>
                {lang === 'vi'
                  ? 'LỚP KIẾN TRÚC 01 // FPT POLYTECHNIC (2021–2024) → UIT – ĐHQG-HCM (2025–2027)'
                  : 'BLUEPRINT 01 // FPT POLYTECHNIC (2021–2024) → UIT – VNU-HCM (2025–2027)'}
              </span>
            </div>
          </motion.div>
        </div>

        {/* 2D Multi-Layer Educational & Tactical Progression Blueprint */}
        <div className="mt-8">
          <OriginBlueprintArt variant="full" />
        </div>

        {/* Dual Academic Foundation + 2D Scroll-Driven Circuit Bridge */}
        <div className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-mono text-sm font-semibold tracking-wider text-[var(--color-ink)] uppercase">
              <span
                aria-hidden="true"
                className="inline-flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500/20 to-sky-500/20 text-[var(--color-accent)]"
              >
                <GraduationCap className="size-4 shrink-0" />
              </span>
              <span>{t.origin.educationHeading}</span>
            </h3>

            <span className="font-mono text-xs text-[var(--color-ink-muted)]">
              {lang === 'vi'
                ? 'Thực hành Phần mềm (GPA 8.0 / 10) → Cử nhân CNTT (UIT – ĐHQG-HCM)'
                : 'Applied Software (GPA 8.0 / 10) → B.S. in IT (UIT – VNU-HCM)'}
            </span>
          </div>

          {/* Scroll-Driven 2D Vector Progression Bridge */}
          <div
            aria-hidden="true"
            className="mt-4 hidden overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface)_80%,transparent)] px-4 py-2.5 lg:block"
          >
            <svg viewBox="0 0 1120 42" fill="none" className="h-9 w-full">
              <line
                x1="36"
                y1="21"
                x2="1084"
                y2="21"
                stroke="var(--color-border-strong)"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <motion.line
                x1="36"
                y1="21"
                x2="1084"
                y2="21"
                stroke="var(--color-accent)"
                strokeWidth="2.5"
                style={{ pathLength: smoothProgress }}
              />
              <circle cx="36" cy="21" r="6" fill="var(--color-accent)" />
              <text
                x="52"
                y="24"
                fill="var(--color-ink)"
                fontSize="10"
                fontFamily="monospace"
                fontWeight="700"
              >
                NODE 01 · FPT POLYTECHNIC (2021–2024 · GPA 8.0 / 10)
              </text>
              <circle
                cx="560"
                cy="21"
                r="5"
                fill="var(--color-accent-secondary)"
              />
              <text
                x="574"
                y="24"
                fill="var(--color-accent-secondary)"
                fontSize="10"
                fontFamily="monospace"
                fontWeight="700"
              >
                NODE 02 · UIT – VNU-HCM (B.S. IT · 2025–2027)
              </text>
              <circle cx="1084" cy="21" r="6" fill="var(--color-signal)" />
            </svg>
          </div>

          <ul className="mt-5 grid gap-5 lg:grid-cols-2">
            {EDUCATION_LIST.map((edu, index) => (
              <motion.li
                key={edu.id}
                initial={{ opacity: 0.01, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.42,
                  delay: index * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <SpotlightTiltCard
                  maxTilt={2.6}
                  className="glass-card group/edu relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-colors hover:border-[var(--color-accent)]/45"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[var(--color-accent)] via-[var(--color-accent-secondary)] to-transparent opacity-70"
                  />
                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
                        0{index + 1} // {edu.period}
                      </span>
                      {edu.badge && (
                        <span className="inline-flex items-center rounded-full border border-[var(--color-accent)]/40 bg-[color-mix(in_oklab,var(--color-accent)_12%,transparent)] px-3 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
                          {edu.badge}
                        </span>
                      )}
                    </div>

                    <h4 className="mt-3 text-lg font-bold text-[var(--color-ink)]">
                      {pick(edu.institution)}
                    </h4>
                    <p className="mt-1 text-sm font-semibold text-[var(--color-signal)]">
                      {pick(edu.degree)}
                    </p>
                    <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                      {pick(edu.note)}
                    </p>
                  </div>

                  {/* 2D Layered Vector Art Plate inside Education Card */}
                  <div className="relative z-10 transition-transform duration-300 group-hover/edu:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/edu:translate-y-0">
                    <EducationLayerArt eduId={edu.id} />
                  </div>
                </SpotlightTiltCard>
              </motion.li>
            ))}
          </ul>
        </div>

        {/* Language Cert + Strategic Mindset Bento */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Certificates */}
          <div className="lg:col-span-4">
            <h3 className="flex items-center gap-2 font-mono text-sm font-semibold tracking-wider text-[var(--color-ink)] uppercase">
              <span
                aria-hidden="true"
                className="inline-flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-[var(--color-signal)]"
              >
                <Award className="size-4 shrink-0" />
              </span>
              <span>{t.origin.certHeading}</span>
            </h3>

            <ul className="mt-5 space-y-4">
              {CERTIFICATES.map((cert, index) => (
                <motion.li
                  key={cert.id}
                  initial={{ opacity: 0.01, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.42,
                    delay: index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <SpotlightTiltCard
                    maxTilt={2.6}
                    className="glass-card group/cert relative overflow-hidden rounded-2xl p-5 transition-colors hover:border-[var(--color-signal)]/45"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[var(--color-signal)] to-transparent opacity-70"
                    />
                    <h4 className="relative z-10 text-base font-bold text-[var(--color-ink)]">
                      {pick(cert.title)}
                    </h4>
                    <p className="relative z-10 mt-1 font-mono text-xs font-semibold text-[var(--color-accent)]">
                      {pick(cert.issuer)}
                    </p>
                    <p className="relative z-10 mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                      {pick(cert.detail)}
                    </p>

                    {/* 2D Layered Language & Advisory Parser Plate */}
                    <div
                      aria-hidden="true"
                      className="relative z-10 mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface-elevated)_88%,transparent)] p-2.5 transition-transform duration-300 group-hover/cert:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/cert:translate-y-0"
                    >
                      <svg viewBox="0 0 280 76" fill="none" className="h-16 w-full">
                        <rect
                          x="8"
                          y="10"
                          width="112"
                          height="56"
                          rx="8"
                          fill="var(--color-surface)"
                          stroke="var(--color-signal)"
                          strokeWidth="1.25"
                        />
                        <text
                          x="18"
                          y="28"
                          fill="var(--color-signal)"
                          fontSize="8.5"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          TOP NOTCH 2
                        </text>
                        <text
                          x="18"
                          y="43"
                          fill="var(--color-ink)"
                          fontSize="8"
                          fontFamily="monospace"
                          fontWeight="600"
                        >
                          EN ↔ VI Tech Docs
                        </text>
                        <text
                          x="18"
                          y="56"
                          fill="var(--color-ink-muted)"
                          fontSize="7.2"
                          fontFamily="monospace"
                        >
                          RFC · Linux · CVE
                        </text>

                        <path
                          d="M120 38 H156"
                          stroke="var(--color-accent)"
                          strokeWidth="1.75"
                          strokeDasharray="3 3"
                        />
                        <circle cx="138" cy="38" r="3" fill="var(--color-accent)" />

                        <rect
                          x="156"
                          y="10"
                          width="116"
                          height="56"
                          rx="8"
                          fill="var(--color-surface)"
                          stroke="var(--color-accent)"
                          strokeWidth="1.25"
                        />
                        <text
                          x="166"
                          y="28"
                          fill="var(--color-accent)"
                          fontSize="8"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          CVE & RUNBOOKS
                        </text>
                        <text
                          x="166"
                          y="43"
                          fill="var(--color-ink)"
                          fontSize="8"
                          fontFamily="monospace"
                        >
                          Global Advisories
                        </text>
                        <text
                          x="166"
                          y="56"
                          fill="var(--color-ink-muted)"
                          fontSize="7.2"
                          fontFamily="monospace"
                        >
                          Verified Clarity
                        </text>
                      </svg>
                    </div>
                  </SpotlightTiltCard>
                </motion.li>
              ))}
            </ul>
          </div>

          {/* Strategic Mindset & Hobbies */}
          <div className="lg:col-span-8">
            <h3 className="flex items-center gap-2 font-mono text-sm font-semibold tracking-wider text-[var(--color-ink)] uppercase">
              <span
                aria-hidden="true"
                className="inline-flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500/20 to-indigo-500/20 text-[var(--color-accent)]"
              >
                <Compass className="size-4 shrink-0" />
              </span>
              <span>{t.origin.mindsetHeading}</span>
            </h3>

            <ul className="mt-5 grid gap-4 sm:grid-cols-3">
              {HOBBIES_LIST.map((hobby, index) => {
                const Icon = HOBBY_ICONS[hobby.icon]
                const accentClasses = HOBBY_ACCENTS[hobby.icon]
                return (
                  <motion.li
                    key={hobby.id}
                    initial={{ opacity: 0.01, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.42,
                      delay: index * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <SpotlightTiltCard
                      maxTilt={2.6}
                      className="glass-card group/hobby flex h-full flex-col justify-between rounded-2xl p-5 transition-colors hover:border-[var(--color-accent)]/45"
                    >
                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`inline-flex size-11 items-center justify-center rounded-xl border bg-gradient-to-br ${accentClasses}`}
                          >
                            <Icon aria-hidden="true" className="size-5 shrink-0" />
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-[var(--color-ink-muted)]">
                            MIND // 0{index + 1}
                          </span>
                        </div>
                        <h4 className="mt-4 text-base font-bold text-[var(--color-ink)]">
                          {pick(hobby.title)}
                        </h4>
                        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                          {pick(hobby.description)}
                        </p>
                      </div>

                      {/* 2D Layered Tactical Vector Art Plate */}
                      <div className="relative z-10 transition-transform duration-300 group-hover/hobby:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/hobby:translate-y-0">
                        <HobbyLayerArt icon={hobby.icon} />
                      </div>
                    </SpotlightTiltCard>
                  </motion.li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
