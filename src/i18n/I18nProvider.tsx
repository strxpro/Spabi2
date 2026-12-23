"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_LOCALE,
  isLocale,
  localeFromLanguages,
  localeFromTimezone,
  type Locale,
} from "./config";
import { PREVIEW } from "@/lib/supabaseConfig";

type I18nCtx = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  /** true dopóki trwa autowykrywanie (geolokalizacja / przeglądarka). */
  detecting: boolean;
  /** true = język zmienił CZŁOWIEK (przełącznik), a nie autowykrywanie przy
   *  starcie — tylko wtedy gramy efektowną animację liter (MorphText). */
  userSwitched: boolean;
};

const Ctx = createContext<I18nCtx | null>(null);
const STORAGE_KEY = "spabinext-locale";

export function I18nProvider({ initial, children }: { initial?: Locale; children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initial ?? DEFAULT_LOCALE);
  const [detecting, setDetecting] = useState(true);
  const [userSwitched, setUserSwitched] = useState(false);

  const setLocale = useCallback((l: Locale) => {
    setUserSwitched(true);
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
      // ciasteczko: przy następnej wizycie serwer od razu poda stronę w tym języku
      document.cookie = `${STORAGE_KEY}=${l}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      /* tryb prywatny — ignoruj */
    }
  }, []);

  // Język wybrał już serwer (layout.tsx). Tu zostaje tylko wybór zapisany w telefonie,
  // a w podglądzie bez serwera: język przeglądarki, potem strefa czasowa jako wskazówka kraju.
  useEffect(() => {
    let next: Locale | null = null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isLocale(saved)) next = saved;
    } catch {
      /* tryb prywatny */
    }
    if (!next && PREVIEW) {
      next =
        localeFromLanguages(navigator.languages?.length ? navigator.languages : [navigator.language]) ??
        localeFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone) ??
        DEFAULT_LOCALE;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (next) setLocaleState(next);
    setDetecting(false);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <Ctx.Provider value={{ locale, setLocale, detecting, userSwitched }}>
      {children}
    </Ctx.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
