import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import type {
  Language,
  LocalizedList,
  LocalizedText,
  RoleLens,
} from '../types/portfolio';

const LANG_STORAGE_KEY = 'portfolio-lang';

const PAGE_TITLES: Record<Language, string> = {
  en: 'Nguyen Duy Khuong — DevOps & Full-Stack Portfolio',
  vi: 'Nguyễn Duy Khương — Portfolio Kỹ Sư DevOps & Vận Hành',
};

function readInitialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'vi') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }

  return 'vi';
}

function applyLanguageDocument(lang: Language): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = lang;
  document.title = PAGE_TITLES[lang];
}

function runWithViewTransition(update: () => void): void {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !prefersReducedMotion
  ) {
    document.startViewTransition(() => {
      flushSync(update);
    });
    return;
  }

  update();
}

export interface PreferencesContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  roleLens: RoleLens;
  setRoleLens: (next: RoleLens) => void;
  t: Translations;
  pick: (text: LocalizedText) => string;
  pickList: (list: LocalizedList) => string[];
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);
  const [roleLens, setRoleLens] = useState<RoleLens>('all');

  useEffect(() => {
    applyLanguageDocument(lang);
  }, [lang]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === LANG_STORAGE_KEY) {
        if (event.newValue === 'en' || event.newValue === 'vi') {
          setLangState(event.newValue);
          applyLanguageDocument(event.newValue);
        }
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const setLang = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
    runWithViewTransition(() => {
      applyLanguageDocument(next);
      setLangState(next);
    });
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'vi' : 'en');
  }, [lang, setLang]);

  const pick = useCallback(
    (text: LocalizedText) => text[lang] ?? text.en,
    [lang],
  );

  const pickList = useCallback(
    (list: LocalizedList) => list[lang] ?? list.en,
    [lang],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      roleLens,
      setRoleLens,
      t: TRANSLATIONS[lang],
      pick,
      pickList,
    }),
    [lang, setLang, toggleLang, roleLens, pick, pickList],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
