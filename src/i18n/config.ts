// ============================================================
// SpabiNext — i18n konfiguracja
// Obsługiwane języki: włoski, polski, angielski, hiszpański,
// francuski, niemiecki. Kolejność = kolejność na przełączniku.
// ============================================================

export const LOCALES = ["it", "pl", "en", "es", "fr", "de"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Metadane każdego języka — natywna nazwa + kod (flagi rysuje <Flag/> jako SVG,
 *  bo flagi emoji nie renderują się na Windows). */
export const LOCALE_META: Record<Locale, { native: string; label: string }> = {
  it: { native: "Italiano", label: "IT" },
  pl: { native: "Polski", label: "PL" },
  en: { native: "English", label: "EN" },
  es: { native: "Español", label: "ES" },
  fr: { native: "Français", label: "FR" },
  de: { native: "Deutsch", label: "DE" },
};

/** Kraj, którego flaga oznacza język. */
export const LOCALE_FLAG: Record<Locale, string> = { it: "IT", pl: "PL", en: "GB", es: "ES", fr: "FR", de: "DE" };

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

// ============================================================
// AUTOWYKRYWANIE JĘZYKA (po zapisanym wyborze gościa):
//   1. język telefonu/przeglądarki (accept-language)
//   2. kraj, z którego gość się łączy (nagłówek x-vercel-ip-country)
//   3. w podglądzie bez serwera: strefa czasowa
// ============================================================

/** Mapowanie kodu kraju (ISO-3166) -> język, dla geolokalizacji po IP. */
const COUNTRY_TO_LOCALE: Record<string, Locale> = {
  // włoski
  IT: "it", SM: "it", VA: "it",
  // polski
  PL: "pl",
  // hiszpański
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es",
  UY: "es", PY: "es", BO: "es", EC: "es", VE: "es", CR: "es",
  PA: "es", GT: "es", HN: "es", SV: "es", NI: "es", DO: "es", CU: "es",
  // francuski
  FR: "fr", BE: "fr", LU: "fr", MC: "fr", SN: "fr", CI: "fr", TN: "fr", MA: "fr",
  // niemiecki
  DE: "de", AT: "de", CH: "de", LI: "de",
  // angielski (także jako lingua franca dla rynków bez własnego tłumaczenia)
  GB: "en", US: "en", IE: "en", CA: "en", AU: "en", NZ: "en", MT: "en",
  ZA: "en", IN: "en", SG: "en", NL: "en", DK: "en", SE: "en", NO: "en",
  FI: "en", IS: "en", CZ: "en", SK: "en", HU: "en", RO: "en", HR: "en",
  SI: "en", GR: "en", PT: "en", BR: "en", JP: "en", KR: "en", IL: "en",
};

/**
 * Mapowanie strefy czasowej -> język. Szybka, offline'owa wskazówka kraju:
 * działa nawet gdy zapytanie geo-IP blokuje adblock.
 */
const TIMEZONE_TO_LOCALE: Record<string, Locale> = {
  "Europe/Rome": "it",
  "Europe/Vatican": "it",
  "Europe/San_Marino": "it",
  "Europe/Malta": "en",
  "Europe/Warsaw": "pl",
  "Europe/Madrid": "es",
  "Atlantic/Canary": "es",
  "Africa/Ceuta": "es",
  "America/Mexico_City": "es",
  "America/Argentina/Buenos_Aires": "es",
  "America/Bogota": "es",
  "America/Santiago": "es",
  "America/Lima": "es",
  "Europe/Paris": "fr",
  "Europe/Brussels": "fr",
  "Europe/Luxembourg": "fr",
  "Europe/Monaco": "fr",
  "Europe/Berlin": "de",
  "Europe/Vienna": "de",
  "Europe/Zurich": "de",
  "Europe/Busingen": "de",
  "Europe/Vaduz": "de",
  "Europe/London": "en",
  "Europe/Dublin": "en",
  "Europe/Amsterdam": "en",
  "Europe/Copenhagen": "en",
  "Europe/Stockholm": "en",
  "Europe/Oslo": "en",
  "Europe/Helsinki": "en",
  "Europe/Prague": "en",
  "Europe/Budapest": "en",
  "Europe/Bucharest": "en",
  "Europe/Athens": "en",
  "Europe/Lisbon": "en",
};

export const localeFromCountry = (country: string | undefined | null): Locale | null => {
  if (!country) return null;
  return COUNTRY_TO_LOCALE[country.toUpperCase()] ?? null;
};

/** Język wg strefy czasowej przeglądarki (np. „Europe/Rome" → it). */
export const localeFromTimezone = (timezone: string | undefined | null): Locale | null => {
  if (!timezone) return null;
  return TIMEZONE_TO_LOCALE[timezone] ?? null;
};

/**
 * Wybiera najlepszy język z listy preferencji przeglądarki
 * (`navigator.languages`, np. ["it-IT", "it", "en-US"]).
 * Kolejność listy = kolejność preferencji użytkownika, więc bierzemy
 * pierwszy język, który mamy przetłumaczony.
 */
export const localeFromLanguages = (languages: readonly string[]): Locale | null => {
  for (const lang of languages) {
    const base = lang.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
};
