import type { Locale } from "@/i18n/config";

// ============================================================
// Ceny: zawsze w EURO, a obok orientacyjnie w walucie języka.
// Kursy przybliżone (statyczne) — pokazywane z „≈".
// EUR-owe języki (it/es/fr/de) nie mają waluty wtórnej.
// ============================================================

type Currency = { code: string; symbol: string; rate: number; pos: "before" | "after" };

const CURRENCY: Record<Locale, Currency | null> = {
  it: null,
  es: null,
  fr: null,
  de: null,
  en: { code: "USD", symbol: "$", rate: 1.08, pos: "before" },
  pl: { code: "PLN", symbol: "zł", rate: 4.3, pos: "after" },
};

/** Wyłuskuje wszystkie kwoty z zapisu ceny ("5,00 / 30,00" → [5, 30]). */
function amounts(price: string): number[] {
  return (price.match(/\d+(?:[.,]\d{1,2})?/g) ?? []).map((v) => parseFloat(v.replace(",", ".")));
}

/**
 * "9,00" → 9.0. Zapisy z wieloma kwotami (kieliszek / butelka „5,00 / 30,00",
 * widełki „da 1,00 a 6,00") → null: nie ma jednej ceny do przeliczenia.
 */
function parseEuro(price: string): number | null {
  const found = amounts(price);
  return found.length === 1 ? found[0] : null;
}

/**
 * Cena euro do wyświetlenia. Znak € trafia PRZED KAŻDĄ kwotą, więc zapisy
 * z dwiema cenami czytają się poprawnie:
 *   "9,00"          → "€ 9,00"
 *   "5,00 / 30,00"  → "€ 5,00 / € 30,00"   (kieliszek / butelka)
 *   "1,00 – 6,00"   → "€ 1,00 – € 6,00"    (widełki dodatków)
 * Gdy € jest już w treści (wpis z panelu admina) — zostawiamy bez zmian.
 */
export const euroPrice = (price: string) =>
  price.includes("€") ? price : price.replace(/\d+(?:[.,]\d{1,2})?/g, (m) => `€ ${m}`);

/**
 * Czy pozycję da się dodać do zamówienia — musi mieć DOKŁADNIE JEDNĄ kwotę.
 * Odpada więc „€ —" (brak ceny), „5,00 / 30,00" (kieliszek albo butelka)
 * i „da 1,00 a 6,00" (widełki) — przy takich zapisach koszyk nie wiedziałby,
 * ile policzyć.
 */
export const hasAmount = (price: string | undefined): boolean =>
  Boolean(price) && parseEuro(price!) !== null;

/** Orientacyjna cena w walucie języka, np. "≈ $10" / "≈ 39 zł", albo null. */
export function localPrice(price: string, locale: Locale): string | null {
  const c = CURRENCY[locale];
  if (!c) return null;
  const v = parseEuro(price);
  if (v == null) return null;
  const rounded = Math.round(v * c.rate);
  return c.pos === "before" ? `≈ ${c.symbol}${rounded}` : `≈ ${rounded} ${c.symbol}`;
}
