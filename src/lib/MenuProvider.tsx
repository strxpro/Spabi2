"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  dictWith, DEFAULT_BUTTONS, DEFAULT_COLORS, DEFAULT_IMAGES, DEFAULT_INFO, fill, textOf,
  type Info, type ImageKey, type SectionId, type SiteButton, type SiteContent, type TextKey,
} from "@/content/model";
import { useI18n } from "@/i18n/I18nProvider";
import { applyHours } from "./openingHours";
import { FALLBACK, toState, type SiteState } from "./site";
import { supabase } from "./supabase";
import { DEMO } from "./supabaseConfig";

/**
 * Jedno źródło danych strony: menu, przełączniki i treści z bazy.
 * Zmiana w panelu, przez bota albo głosem pojawia się u gościa od razu
 * (Supabase Realtime na menu_items, menu_categories i site_settings).
 */

const Ctx = createContext<SiteState>(FALLBACK);

/** Demo nie ma bazy z podglądem na żywo, więc widoczna karta pyta serwer co kilka sekund (zwykle dostaje puste 304). */
function pollLive(set: (s: SiteState) => void) {
  let etag = "";
  let dead = false;
  const ask = async () => {
    if (document.hidden) return;
    const r = await fetch("/api/live", { headers: etag ? { "if-none-match": etag } : {}, cache: "no-store" }).catch(() => null);
    if (dead || !r || r.status !== 200) return;
    const first = !etag;
    etag = r.headers.get("etag") ?? "";
    const s = (await r.json().catch(() => null)) as SiteState | null;
    // pierwsza odpowiedź to zwykle to samo, co przyszło z serwerem: nie przerysowujemy strony bez potrzeby
    if (s && !dead && !(first && !s.gate && etag === sessionStorage.getItem("spabi-live"))) set(s);
    try {
      sessionStorage.setItem("spabi-live", etag);
    } catch {}
  };
  const t = setInterval(ask, 5000);
  const now = () => void ask();
  document.addEventListener("visibilitychange", now);
  window.addEventListener("spabi-live", now);
  return () => {
    dead = true;
    clearInterval(t);
    document.removeEventListener("visibilitychange", now);
    window.removeEventListener("spabi-live", now);
  };
}

export function MenuProvider({ initial, children }: { initial?: SiteState; children: React.ReactNode }) {
  const [state, setState] = useState<SiteState>(initial ?? FALLBACK);

  useEffect(() => {
    const db = supabase;
    if (!db) return DEMO ? pollLive(setState) : undefined;
    let dead = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      const [s, c, i] = await Promise.all([
        db.from("site_settings").select("key,value"),
        db.from("menu_categories").select("*").order("sort"),
        db.from("menu_items").select("*").order("sort"),
      ]);
      if (!dead) setState((prev) => toState(s.error ? null : s.data, c.error ? null : c.data, i.error ? null : i.data, prev));
    };
    // serwer już dał komplet; dociągamy tylko, gdy strona przyszła bez bazy
    if (!initial?.live) void load();
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 350);
    };
    const ch = db.channel("spabi-live");
    for (const table of ["menu_items", "menu_categories", "site_settings"]) {
      ch.on("postgres_changes", { event: "*", schema: "public", table }, soon);
    }
    ch.subscribe();
    return () => {
      dead = true;
      clearTimeout(timer);
      void db.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ktoś właśnie zamknął albo otworzył stronę: goście widzą to od razu
  useEffect(() => {
    if (initial && state.gate !== initial.gate && !/^\/(admin|strx)/.test(location.pathname)) location.reload();
  }, [state.gate, initial]);

  // godziny z panelu zasilają też wybór godzin odbioru i rezerwacji
  applyHours(state.content.hours);

  // kolory z panelu → zmienne CSS
  useEffect(() => {
    const root = document.documentElement;
    for (const k of Object.keys(DEFAULT_COLORS) as (keyof typeof DEFAULT_COLORS)[]) {
      const v = state.content.colors?.[k];
      if (v) root.style.setProperty(`--color-${k}`, v);
      else root.style.removeProperty(`--color-${k}`);
    }
  }, [state.content.colors]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useMenu = () => useContext(Ctx);

export type Tx = (key: TextKey, vars?: Record<string, string | number>) => string;

/** Teksty i ustawienia strony w języku gościa, już ze zmianami z panelu. */
export function useSite() {
  const s = useContext(Ctx);
  const { locale } = useI18n();
  return useMemo(() => {
    const c: SiteContent = s.content;
    const tx: Tx = (key, vars) => fill(textOf(c, key, locale), vars);
    const info: Info = { ...DEFAULT_INFO, ...c.info };
    const img = (k: ImageKey) => c.images?.[k] || DEFAULT_IMAGES[k];
    const show = (id: SectionId) => c.sections?.[id] !== false;
    const buttons: SiteButton[] = (c.buttons?.length ? c.buttons : DEFAULT_BUTTONS).filter((b) => b.on);
    const label = (b: SiteButton) => b.label[locale] || b.label.it || b.label.en || "";
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(info.mapsQuery)}`;
    const tel = `tel:${info.phone.replace(/[^\d+]/g, "")}`;
    return { ...s, locale, tx, info, img, show, buttons, label, mapsUrl, tel };
  }, [s, locale]);
}

/** Teksty modułu zamówień (ze zmianami z panelu). */
export function useT() {
  const s = useContext(Ctx);
  const { locale } = useI18n();
  return useMemo(() => dictWith(s.content, locale), [s.content, locale]);
}
