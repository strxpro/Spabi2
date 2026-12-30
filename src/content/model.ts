import { LOCALES, type Locale } from "@/i18n/config";
import { DICTIONARIES, type Dict } from "@/i18n/dictionaries";
import { TEXTS, type TextEntry, type TextKey } from "./registry";

/**
 * Wszystko, co właściciel może zmienić w /admin albo głosem.
 * Baza trzyma TYLKO różnice (site_settings.site_content); reszta to wartości stąd.
 */

export type Range = [string, string];
export type Info = {
  phone: string;
  email: string;
  street: string;
  city: string;
  mapsQuery: string;
  facebook: string;
  instagram: string;
  wifiName: string;
  wifiPassword: string;
  cover: string;
  /** nazwa firmy i P.IVA do stopki i polityki prywatności */
  company: string;
  vat: string;
};

export type ButtonAction = "menu" | "contact" | "where" | "call" | "hours" | "hunger" | "order" | "link";
export type SiteButton = { label: Partial<Record<Locale, string>>; action: ButtonAction; url?: string; on: boolean };

/** `photos` to nie sekcja, tylko przełącznik wygenerowanych zdjęć dań (własne zdjęcia z panelu widać zawsze). */
export const SECTIONS = ["story", "menu", "photos", "hunger", "contact", "where", "news", "chat", "tips", "cta"] as const;
export type SectionId = (typeof SECTIONS)[number];

export const COLOR_KEYS = ["red", "pink", "basil", "night", "amber"] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export const IMAGE_KEYS = ["logoNight", "logo", "facade", "facadeOff", "entrance", "pizza1", "pizza2", "pizza3", "pizza4"] as const;
export type ImageKey = (typeof IMAGE_KEYS)[number];

/** Pasek z nowością: tekst we wszystkich językach, opcjonalnie danie, do którego prowadzi. */
export type Banner = { on: boolean; text: Partial<Record<Locale, string>>; dish?: string; until?: string };

export type SiteContent = {
  banner?: Banner;
  texts?: Record<string, Partial<Record<Locale, string>>>;
  info?: Partial<Info>;
  hours?: Record<string, Range[]>;
  buttons?: SiteButton[];
  sections?: Partial<Record<SectionId, boolean>>;
  colors?: Partial<Record<ColorKey, string>>;
  images?: Partial<Record<ImageKey, string>>;
};

export const DEFAULT_INFO: Info = {
  phone: "+39 0789 755566",
  email: "info@spabinext.com",
  street: "Piazza Villamarina 28",
  city: "07028 Santa Teresa Gallura",
  mapsQuery: "Piazza Villamarina 28, 07028 Santa Teresa Gallura",
  facebook: "",
  instagram: "",
  wifiName: "SPABIFREELINE",
  // hasło wpisuje się w panelu; w repozytorium go nie ma, bo jest publiczne
  wifiPassword: process.env.NEXT_PUBLIC_WIFI_PASSWORD ?? "",
  cover: "2,00",
  company: "Spabi Next",
  vat: "",
};

const DAY: Range[] = [["12:00", "14:30"], ["19:00", "22:45"]];
/** 0 = niedziela … 6 = sobota */
export const DEFAULT_HOURS: Record<string, Range[]> = { "0": DAY, "1": DAY, "2": DAY, "3": DAY, "4": DAY, "5": DAY, "6": DAY };

const b = (action: ButtonAction, it: string, pl: string, en: string, es: string, fr: string, de: string): SiteButton => ({
  action, on: true, label: { it, pl, en, es, fr, de },
});
/** Pięć przycisków ze szkicu klienta: panel w prawym górnym rogu. */
export const DEFAULT_BUTTONS: SiteButton[] = [
  b("menu", "Menù", "Menu", "Menu", "Menú", "Menu", "Karte"),
  b("contact", "Scrivici", "Napisz", "Write", "Escribe", "Écrire", "Kontakt"),
  b("where", "Dove", "Dojazd", "Find us", "Dónde", "Où", "Anfahrt"),
  b("call", "Chiama", "Zadzwoń", "Call", "Llama", "Appeler", "Anrufen"),
  b("hours", "Orari", "Godziny", "Hours", "Horario", "Horaires", "Zeiten"),
];

export const DEFAULT_COLORS: Record<ColorKey, string> = {
  red: "#D5121E",
  pink: "#FFCFC7",
  basil: "#0F4A35",
  night: "#000000",
  amber: "#FFB84D",
};

export const DEFAULT_IMAGES: Record<ImageKey, string> = {
  logoNight: "/img/logo-notte.webp",
  logo: "/img/logo.webp",
  facade: "/img/veranda.webp",
  facadeOff: "/img/veranda-off.webp",
  entrance: "/img/ingresso.webp",
  pizza1: "/img/pizza-1.webp",
  pizza2: "/img/pizza-2.webp",
  pizza3: "/img/pizza-3.webp",
  pizza4: "/img/pizza-4.webp",
};

/* ── teksty modułu zamówień (dictionaries.ts → reserve.*) też są edytowalne ── */
const reserveKeys = Object.keys(DICTIONARIES.it.reserve) as (keyof Dict["reserve"])[];
const ORDER_TEXTS: Record<string, TextEntry> = Object.fromEntries(
  reserveKeys.map((k) => [
    `reserve.${k}`,
    {
      group: "order",
      label: DICTIONARIES.it.reserve[k].slice(0, 48),
      v: Object.fromEntries(LOCALES.map((l) => [l, DICTIONARIES[l].reserve[k]])) as Record<Locale, string>,
    },
  ])
);

/** Pełny spis edytowalnych tekstów (panel i bot korzystają z tego samego). */
export const ALL_TEXTS: Record<string, TextEntry> = { ...TEXTS, ...ORDER_TEXTS };

export const textOf = (c: SiteContent, key: string, locale: Locale): string =>
  c.texts?.[key]?.[locale] ?? ALL_TEXTS[key]?.v[locale] ?? "";

export const fill = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;

/** Słownik modułu zamówień z nałożonymi zmianami z panelu. */
export function dictWith(c: SiteContent, locale: Locale): Dict {
  const base = DICTIONARIES[locale];
  const reserve = Object.fromEntries(reserveKeys.map((k) => [k, textOf(c, `reserve.${k}`, locale)])) as Dict["reserve"];
  return { ...base, reserve };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** Scala poprawkę z panelu/bota. `null` kasuje zmianę, czyli przywraca wartość domyślną. */
export function mergeContent(base: SiteContent, patch: Record<string, unknown>): SiteContent {
  const walk = (a: unknown, p: unknown): unknown => {
    if (!isObj(p)) return p;
    const out: Record<string, unknown> = isObj(a) ? { ...a } : {};
    for (const [k, v] of Object.entries(p)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      if (v === null) delete out[k];
      else out[k] = walk(out[k], v);
    }
    return out;
  };
  return walk(base, patch) as SiteContent;
}

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const safeUrl = (s: string) => s === "" || s.startsWith("/") || /^https:\/\//.test(s);

/** Zanim cokolwiek trafi do bazy: tylko znane klucze i poprawne wartości. */
export function cleanContent(raw: unknown): SiteContent {
  const r = isObj(raw) ? raw : {};
  const out: SiteContent = {};
  if (isObj(r.texts)) {
    const texts: NonNullable<SiteContent["texts"]> = {};
    for (const [k, v] of Object.entries(r.texts)) {
      if (!(k in ALL_TEXTS) || !isObj(v)) continue;
      const row: Partial<Record<Locale, string>> = {};
      for (const l of LOCALES) if (typeof v[l] === "string") row[l] = (v[l] as string).slice(0, 2000);
      if (Object.keys(row).length) texts[k] = row;
    }
    if (Object.keys(texts).length) out.texts = texts;
  }
  if (isObj(r.banner) && isObj(r.banner.text)) {
    const text: Partial<Record<Locale, string>> = {};
    for (const l of LOCALES) if (typeof r.banner.text[l] === "string") text[l] = (r.banner.text[l] as string).trim().slice(0, 160);
    if (Object.values(text).some(Boolean)) {
      out.banner = { on: r.banner.on !== false, text };
      if (typeof r.banner.dish === "string" && r.banner.dish) out.banner.dish = r.banner.dish.slice(0, 160);
      if (typeof r.banner.until === "string" && /^\d{4}-\d\d-\d\d$/.test(r.banner.until)) out.banner.until = r.banner.until;
    }
  }
  if (isObj(r.info)) {
    const info: Partial<Info> = {};
    for (const k of Object.keys(DEFAULT_INFO) as (keyof Info)[]) {
      const v = r.info[k];
      if (typeof v !== "string") continue;
      if ((k === "facebook" || k === "instagram") && !safeUrl(v.trim())) continue;
      info[k] = v.trim().slice(0, 300);
    }
    if (Object.keys(info).length) out.info = info;
  }
  if (isObj(r.hours)) {
    const hours: Record<string, Range[]> = {};
    for (let d = 0; d < 7; d++) {
      const v = r.hours[String(d)];
      if (!Array.isArray(v)) continue;
      hours[String(d)] = v
        .filter((x): x is Range => Array.isArray(x) && x.length === 2 && HM.test(String(x[0])) && HM.test(String(x[1])) && x[0] < x[1])
        .slice(0, 3)
        .sort((a, c) => a[0].localeCompare(c[0]));
    }
    if (Object.keys(hours).length) out.hours = hours;
  }
  if (Array.isArray(r.buttons)) {
    const acts: ButtonAction[] = ["menu", "contact", "where", "call", "hours", "hunger", "order", "link"];
    out.buttons = r.buttons
      .filter(isObj)
      .slice(0, 5)
      .map((x) => {
        const label: Partial<Record<Locale, string>> = {};
        if (isObj(x.label)) for (const l of LOCALES) if (typeof x.label[l] === "string") label[l] = (x.label[l] as string).slice(0, 24);
        const url = typeof x.url === "string" && safeUrl(x.url.trim()) ? x.url.trim().slice(0, 300) : "";
        return { label, action: acts.includes(x.action as ButtonAction) ? (x.action as ButtonAction) : "menu", url, on: x.on !== false };
      });
  }
  if (isObj(r.sections)) {
    const s: Partial<Record<SectionId, boolean>> = {};
    for (const id of SECTIONS) if (typeof r.sections[id] === "boolean") s[id] = r.sections[id] as boolean;
    if (Object.keys(s).length) out.sections = s;
  }
  if (isObj(r.colors)) {
    const c: Partial<Record<ColorKey, string>> = {};
    for (const k of COLOR_KEYS) if (typeof r.colors[k] === "string" && COLOR.test(r.colors[k] as string)) c[k] = r.colors[k] as string;
    if (Object.keys(c).length) out.colors = c;
  }
  if (isObj(r.images)) {
    const i: Partial<Record<ImageKey, string>> = {};
    for (const k of IMAGE_KEYS) {
      const v = r.images[k];
      if (typeof v === "string" && v && safeUrl(v)) i[k] = v.slice(0, 500);
    }
    if (Object.keys(i).length) out.images = i;
  }
  return out;
}

export type { TextKey };
