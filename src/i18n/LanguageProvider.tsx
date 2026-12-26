"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  defaultLanguage,
  translate,
  type Language,
  type TranslationKey,
} from "./translations";

const STORAGE_KEY = "sellkoro-language";

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(defaultLanguage);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "bn" || saved === "de" || saved === "en") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore persisted language after hydration to avoid SSR/client mismatch
        setLanguageState(saved);
      }
    } catch {
      // localStorage is unavailable; keep the default language.
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = language;
    if (language === "bn") {
      document.body.style.setProperty(
        "font-family",
        "var(--font-hind-siliguri), system-ui, sans-serif",
      );
    } else {
      document.body.style.removeProperty("font-family");
    }
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage: (next: Language) => {
      setLanguageState(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // localStorage is unavailable; the selection is not persisted.
      }
    },
    t: (key, params) => translate(language, key, params),
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useI18n must be used within a LanguageProvider");
  }
  return context;
}
