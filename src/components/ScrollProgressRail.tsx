import { motion, useScroll, useSpring } from 'motion/react'
import { usePreferences } from '../context/PreferencesContext'

interface ScrollProgressRailProps {
  activeSection?: string
}

export function ScrollProgressRail({
  activeSection = 'prologue',
}: ScrollProgressRailProps) {
  const { lang, t } = usePreferences()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  })

  const chapters = [
    { id: 'prologue', num: '01', label: t.nav.prologue },
    { id: 'battleground', num: '02', label: t.nav.battleground },
    { id: 'skills', num: '03', label: t.nav.skills },
    { id: 'projects', num: '04', label: t.nav.projects },
    { id: 'contact', num: '05', label: t.nav.contact },
  ]

  return (
    <>
      {/* Spring-damped luminous top scroll progress indicator */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
      >
        <motion.div
          style={{ scaleX }}
          className="h-full w-full origin-left bg-gradient-to-r from-teal-600 via-sky-500 to-amber-500 shadow-[0_0_12px_color-mix(in_oklab,var(--color-accent)_60%,transparent)]"
        />
      </div>

      {/* Minimal floating edge dot-rail for ultra-wide desktop (never overlaps max-w-7xl) */}
      <aside
        aria-label={lang === 'vi' ? 'Thanh tiến độ đọc' : 'Reading progress'}
        className="no-print fixed right-3.5 top-1/2 z-30 hidden -translate-y-1/2 2xl:flex"
      >
        <nav
          aria-label={lang === 'vi' ? 'Mục lục chương' : 'Chapter outline'}
          className="flex flex-col items-end gap-2"
        >
          {chapters.map((chapter) => {
            const isActive = activeSection === chapter.id
            return (
              <a
                key={chapter.id}
                href={`#${chapter.id}`}
                aria-label={`${chapter.num} · ${chapter.label}`}
                aria-current={isActive ? 'location' : undefined}
                className="group relative inline-flex min-h-7 items-center justify-end gap-2 rounded-full px-1 py-0.5 transition-colors"
              >
                {/* Floating tooltip pill appearing gracefully on active or hover/focus */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] whitespace-nowrap shadow-xs backdrop-blur-md transition-all duration-200 ${isActive
                      ? 'translate-x-0 border-[var(--color-accent)]/40 bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] font-semibold text-[var(--color-accent)] opacity-100'
                      : 'translate-x-2 border-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface)_90%,transparent)] font-medium text-[var(--color-ink-secondary)] opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100'
                    }`}
                >
                  <span className="font-mono text-[10px] opacity-75">
                    {chapter.num}
                  </span>
                  <span>{chapter.label}</span>
                </span>

                {/* Luminous capsule dot indicator */}
                <span
                  aria-hidden="true"
                  className={`inline-block rounded-full transition-all duration-200 ${isActive
                      ? 'h-2.5 w-6 bg-gradient-to-r from-[var(--color-accent)] via-[var(--color-accent-secondary)] to-[var(--color-signal)] shadow-[0_0_10px_color-mix(in_oklab,var(--color-accent)_55%,transparent)]'
                      : 'size-2 bg-[var(--color-border-strong)] group-hover:w-3.5 group-hover:bg-[var(--color-accent)] group-focus-visible:w-3.5 group-focus-visible:bg-[var(--color-accent)]'
                    }`}
                />
              </a>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
