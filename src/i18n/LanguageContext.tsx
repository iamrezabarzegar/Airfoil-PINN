import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { en } from './en';
import { fa } from './fa';
import type { Direction, Lang, Strings } from './types';

const STORAGE_KEY = 'airfoil-demo:lang';
const DICTS: Record<Lang, Strings> = { en, fa };

export interface I18nValue {
  lang: Lang;
  strings: Strings;
  dir: Direction;
  isRtl: boolean;
  setLang: (lang: Lang) => void;
  /** Fill {placeholders} in a template string. */
  t: (template: string, vars: Record<string, string>) => string;
  /** Locale-aware number, with Persian digits in fa. */
  num: (value: number, fractionDigits?: number) => string;
  /** Locale-aware percentage; `value` is a fraction, e.g. 0.12 -> "12.00%". */
  pct: (value: number, fractionDigits?: number) => string;
}

const LanguageContext = createContext<I18nValue | null>(null);

function readInitialLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'fa' ? 'fa' : 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  const strings = DICTS[lang];
  const dir = strings.dir;

  useEffect(() => {
    const root = document.documentElement;
    root.lang = strings.htmlLang;
    root.dir = dir;
    document.body.classList.toggle('lang-fa', lang === 'fa');
    localStorage.setItem(STORAGE_KEY, lang);
  }, [lang, dir, strings.htmlLang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);

  const value = useMemo<I18nValue>(() => {
    const locale = lang === 'fa' ? 'fa-IR' : 'en-US';

    return {
      lang,
      strings,
      dir,
      isRtl: dir === 'rtl',
      setLang,
      t: (template, vars) =>
        template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match),
      num: (value, fractionDigits = 2) =>
        new Intl.NumberFormat(locale, {
          minimumFractionDigits: fractionDigits,
          maximumFractionDigits: fractionDigits,
        }).format(value),
      pct: (value, fractionDigits = 2) =>
        new Intl.NumberFormat(locale, {
          style: 'percent',
          minimumFractionDigits: fractionDigits,
          maximumFractionDigits: fractionDigits,
        }).format(value),
    };
  }, [lang, strings, dir, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>');
  return ctx;
}
