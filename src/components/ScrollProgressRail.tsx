import { motion, useScroll, useSpring } from 'motion/react';
import { usePreferences } from '../context/PreferencesContext';

interface ScrollProgressRailProps {
  activeSection?: string;
}

export function ScrollProgressRail({
  activeSection = 'prologue',
}: ScrollProgressRailProps) {
  const { lang, t } = usePreferences();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  const chapters = [
    { id: 'prologue', num: '01', label: t.nav.prologue },
    { id: 'battleground', num: '02', label: t.nav.battleground },
    { id: 'skills', num: '03', label: t.nav.skills },
    { id: 'projects', num: '04', label: t.nav.projects },
    { id: 'contact', num: '05', label: t.nav.contact },
  ];

  return (
    <>
      {/* Disciplined 2px single-accent architectural top progress bar */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent"
      >
        <motion.div
          style={{ scaleX }}
          className="h-full w-full origin-left bg-[var(--color-accent)]"
        />
      </div>

      {/* Minimal Swiss hairline index rail for ultra-wide desktop */}
      <aside
        aria-label={lang === 'vi' ? 'Thanh tiến độ đọc' : 'Reading progress'}
        className="no-print fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 2xl:flex"
      >
        <nav
          aria-label={lang === 'vi' ? 'Mục lục chương' : 'Chapter outline'}
          className="flex flex-col items-end gap-2"
        >
          {chapters.map((chapter) => {
            const isActive = activeSection === chapter.id;
            return (
              <a
                key={chapter.id}
                href={`#${chapter.id}`}
                aria-label={`${chapter.num} · ${chapter.label}`}
                aria-current={isActive ? 'location' : undefined}
                className="group relative inline-flex min-h-7 items-center justify-end gap-2.5 rounded-[4px] px-1 py-0.5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                {/* Floating architectural label */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] tracking-[0.08em] whitespace-nowrap uppercase backdrop-blur-md transition-[opacity,transform,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'translate-x-0 border-[#0F766E]/45 bg-[#F7F6F2]/94 font-bold text-[#0F5E57] opacity-100'
                      : 'translate-x-1.5 border-[#111113]/14 bg-[#F7F6F2]/92 font-medium text-[#2F333A] opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100'
                  }`}
                >
                  <span className="tabular-nums opacity-75">{chapter.num}</span>
                  <span>{chapter.label}</span>
                </span>

                {/* Sharp 2px architectural tick mark */}
                <span
                  aria-hidden="true"
                  className={`inline-block h-[2px] origin-right transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'w-6 bg-[var(--color-accent)]'
                      : 'w-2.5 bg-[var(--color-border-strong)] group-hover:scale-x-150 group-hover:bg-[var(--color-accent)] group-focus-visible:scale-x-150 group-focus-visible:bg-[var(--color-accent)]'
                  }`}
                />
              </a>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
