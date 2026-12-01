import { Globe, Menu, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useId, useState } from 'react';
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

const NAV_CHAPTERS = [
  { id: 'prologue', index: '01', labelKey: 'prologue' },
  { id: 'battleground', index: '02', labelKey: 'battleground' },
  { id: 'skills', index: '03', labelKey: 'skills' },
  { id: 'projects', index: '04', labelKey: 'projects' },
  { id: 'contact', index: '05', labelKey: 'contact' },
] as const satisfies readonly {
  id: ChapterId;
  index: string;
  labelKey: 'prologue' | 'battleground' | 'skills' | 'projects' | 'contact';
}[];

const DARK_STAGE_CHAPTERS = new Set<string>(['battleground', 'skills', 'projects']);

export function Navbar({ activeSection = 'prologue', onNavigate }: NavbarProps) {
  const { lang, setLang, t } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuId = useId();

  const isDarkStage = DARK_STAGE_CHAPTERS.has(activeSection);

  const navItems: NavSectionItem[] = NAV_CHAPTERS.map((ch) => ({
    id: ch.id,
    num: ch.index,
    label: t.nav[ch.labelKey],
  }));

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleSelectChapter = (chapter: ChapterId) => {
    setMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(chapter);
      return;
    }
    window.dispatchEvent(
      new CustomEvent('portfolio:navigate-slide', { detail: { chapter, progress: 0 } }),
    );
  };

  return (
    <header
      className={`no-print fixed inset-x-0 top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isDarkStage
          ? 'border-white/12 bg-[#111113]/82 text-[#F7F6F2]'
          : 'border-[#111113]/14 bg-[#F7F6F2]/96 text-[#111113]'
      }`}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Architectural Monogram Identity Anchor */}
        <button
          type="button"
          onClick={() => handleSelectChapter('prologue')}
          className={`group inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[4px] px-1.5 font-mono text-xs font-bold tracking-[0.14em] uppercase transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDarkStage
              ? 'text-[#F7F6F2] hover:text-[#5EEAD4]'
              : 'text-[#111113] hover:text-[#0F766E]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-[1px] transition-colors duration-200 ${
              isDarkStage ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'
            }`}
          />
          <span>NDK</span>
          <span
            aria-hidden="true"
            className={`hidden text-[10px] font-medium tracking-[0.12em] sm:inline ${
              isDarkStage ? 'text-[#A1A8B8]' : 'text-[#525866]'
            }`}
          >
            / 26
          </span>
          <span className="sr-only"> — {t.nav.prologue}</span>
        </button>

        {/* Center: Desktop 6-Chapter Architectural Index */}
        <nav
          aria-label={t.nav.primaryAriaLabel}
          className="hidden items-center gap-0.5 lg:gap-1 md:flex"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectChapter(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[4px] px-1.5 py-1.5 font-mono text-[10.5px] tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] lg:px-2.5 lg:text-[11px] lg:tracking-[0.08em] ${
                  isActive
                    ? isDarkStage
                      ? 'font-bold text-[#5EEAD4]'
                      : 'font-bold text-[#0A4F4A]'
                    : isDarkStage
                      ? 'font-medium text-[#CBD5E1] hover:text-[#F7F6F2]'
                      : 'font-medium text-[#2F333A] hover:text-[#111113]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`text-[10px] tabular-nums ${
                    isActive
                      ? isDarkStage
                        ? 'text-[#2DD4BF]'
                        : 'text-[#0A4F4A]'
                      : isDarkStage
                        ? 'text-[#CBD5E1]'
                        : 'text-[#3B404A]'
                  }`}
                >
                  {item.num}
                </span>
                <span>{item.label}</span>
                {isActive ? (
                  <motion.span
                    layoutId="nav-active-rule"
                    aria-hidden="true"
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`absolute inset-x-1.5 bottom-0 h-[2px] lg:inset-x-2.5 ${
                      isDarkStage ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Right: Language Switcher + Mobile Menu Button */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label={t.controls.langToggleLabel}
            className={`inline-flex items-center rounded-[4px] border p-0.5 transition-colors duration-200 ${
              isDarkStage
                ? 'border-white/18 bg-white/[0.06]'
                : 'border-[#111113]/20 bg-white/90'
            }`}
          >
            <span
              aria-hidden="true"
              className={`hidden items-center pl-1.5 pr-1 sm:inline-flex ${
                isDarkStage ? 'text-[#CBD5E1]' : 'text-[#525866]'
              }`}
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
                  className={`relative z-0 inline-flex min-h-7 min-w-8 cursor-pointer items-center justify-center rounded-[3px] px-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active
                      ? isDarkStage
                        ? 'text-[#111113]'
                        : 'text-white'
                      : isDarkStage
                        ? 'text-[#E2E8F0] hover:text-white'
                        : 'text-[#2F333A] hover:text-[#111113]'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="lang-pill"
                      aria-hidden="true"
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute inset-0 -z-10 rounded-[3px] ${
                        isDarkStage ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'
                      }`}
                    />
                  ) : null}
                  <span>{code}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuId}
            aria-label={mobileMenuOpen ? t.nav.closeMenuAriaLabel : t.nav.openMenuAriaLabel}
            className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-[4px] border transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
              isDarkStage
                ? 'border-white/18 bg-white/[0.06] text-[#F7F6F2] hover:border-[#2DD4BF] hover:text-[#5EEAD4]'
                : 'border-[#111113]/20 bg-white/90 text-[#111113] hover:border-[#0F766E] hover:text-[#0F766E]'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Chapter Drawer */}
      {mobileMenuOpen ? (
        <nav
          id={mobileMenuId}
          aria-label={t.nav.mobileAriaLabel}
          className={`border-t px-4 py-2.5 md:hidden ${
            isDarkStage
              ? 'border-white/12 bg-[#111113]/96 text-[#F7F6F2]'
              : 'border-[#111113]/12 bg-[#F7F6F2]/96 text-[#111113]'
          }`}
        >
          <ul role="list" className="divide-y divide-current/10">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-10 w-full cursor-pointer items-center justify-between px-2 py-2 text-left font-mono text-xs tracking-[0.1em] uppercase transition-colors duration-150 ${
                      isActive
                        ? isDarkStage
                          ? 'font-bold text-[#5EEAD4]'
                          : 'font-bold text-[#0F5E57]'
                        : isDarkStage
                          ? 'font-medium text-[#E2E8F0] hover:text-white'
                          : 'font-medium text-[#2F333A] hover:text-[#111113]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <span className="text-[11px] tabular-nums opacity-75">{item.num}</span>
                      <span>{item.label}</span>
                    </span>
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className={`h-[2px] w-5 ${isDarkStage ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'}`}
                      />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      {/* Razor-thin 2px Continuous Master Video Timeline Bar (GPU compositor scaleX) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden ${
          isDarkStage ? 'bg-white/[0.06]' : 'bg-[#111113]/[0.06]'
        }`}
      >
        <div
          style={{
            transform: 'scaleX(var(--master-progress, 0))',
            transformOrigin: 'left center',
          }}
          className={`h-full w-full will-change-transform motion-reduce:transition-none ${
            isDarkStage ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'
          }`}
        />
      </div>
    </header>
  );
}
