import { Globe } from 'lucide-react';
import { motion } from 'motion/react';
import { usePreferences } from '../context/PreferencesContext';
import type { ChapterId } from '../types/portfolio';

export interface NavSectionItem {
  id: ChapterId;
  num: string;
  label: string;
}

interface NavbarProps {
  activeSection?: ChapterId | string;
  onNavigate?: (chapter: ChapterId) => void;
}

export function Navbar(_props: NavbarProps) {
  const { lang, setLang, t } = usePreferences();

  return (
    <div className="no-print fixed top-4 right-4 z-50">
      <div
        role="group"
        aria-label={t.controls.langToggleLabel}
        className="inline-flex items-center rounded-md border border-[var(--color-border-strong)] bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-0.5 shadow-sm backdrop-blur-md"
      >
        <span
          aria-hidden="true"
          className="hidden items-center pl-1.5 pr-1 text-[var(--color-ink-muted)] sm:inline-flex"
        >
          <Globe className="size-3.5" />
        </span>
        {(['en', 'vi'] as const).map((code) => {
          const active = lang === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              aria-pressed={active}
              className={`relative z-0 inline-flex min-h-7 min-w-8 cursor-pointer items-center justify-center rounded-sm px-2 font-mono text-xs font-semibold uppercase tracking-wider transition-colors duration-200 ${
                active
                  ? 'text-[var(--color-accent-ink)]'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="lang-pill"
                  aria-hidden="true"
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 -z-10 rounded-sm bg-[var(--color-accent)]"
                />
              )}
              <span>{code}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
