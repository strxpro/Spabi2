"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_LOCALE,
  isLocale,
  localeFromCountry,
  localeFromLanguages,
  localeFromTimezone,
  type Locale,
} from "./config";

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

  // Autowykrywanie języka — pierwsza wskazówka, która da wynik, wygrywa:
  //   1) zapisany wybór użytkownika (localStorage)
  //   2) język przeglądarki (navigator.languages)
  //   3) strefa czasowa (Intl — offline, natychmiast)
  //   4) geolokalizacja po IP (z timeoutem), na końcu DEFAULT_LOCALE
  useEffect(() => {
    let cancelled = false;

    const apply = (l: Locale) => {
      if (!cancelled) {
        setLocaleState(l);
        setDetecting(false);
      }
    };

    // 1) zapisany wybór ma najwyższy priorytet
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isLocale(saved)) {
        apply(saved);
        return;
      }
    } catch {
      /* ignoruj */
    }

    // 2) JĘZYK PRZEGLĄDARKI — główne kryterium. Gość z włoską przeglądarką
    //    dostaje włoski, z niemiecką niemiecki itd., bez żadnego klikania.
    const fromBrowser = localeFromLanguages(
      navigator.languages?.length ? navigator.languages : [navigator.language]
    );
    if (fromBrowser) {
      apply(fromBrowser);
      return;
    }

    // 3) strefa czasowa — natychmiastowa, offline'owa wskazówka kraju
    // (działa nawet gdy zapytanie geo-IP jest zablokowane przez adblock)
    try {
      const fromTz = localeFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      if (fromTz) {
        apply(fromTz);
        return;
      }
    } catch {
      /* starsze przeglądarki — lecimy dalej do geo-IP */
    }

    // 4) geolokalizacja po IP (z bezpiecznym timeoutem)
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2500);

    fetch("https://ipapi.co/json/", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("geo failed"))))
      .then((data: { country_code?: string }) => {
        const fromGeo = localeFromCountry(data.country_code);
        apply(fromGeo ?? DEFAULT_LOCALE);
      })
      .catch(() => apply(DEFAULT_LOCALE))
      .finally(() => window.clearTimeout(timeout));

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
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
