import { effectiveAllergens } from "./allergens";
import type { MenuCategory, MenuItem } from "./menuData";

/** Rozpoznawanie dań do filtrów i pomocnika głodu. Tylko z tego, co jest na karcie. */
export const MEAT =
  /prosciutto|salsicc|wurstel|pancetta|bacon|speck|cavallo|hamburger|cotoletta|pollo|carne|ragu|salumi|nduja|manzo|maiale|capocollo|entrecote|costata|picanha|diaframma|scottona|parasangue|ascolana|lasagna|nuggets|suppl|completa|sentimento|cinghiale|taglierino|horse|burger|\bpig\b|milano|\btris\b|\brico\b/i;
export const FISH = /acciugh|tonno|salmon|bottarga|polpo|octopus|calamar|gamber|\bmare\b|insalata-mare|pescatora|squid|completa|sentimento|\brico\b/i;
const HOT = /nduja|piccante|\bmex\b/i;
export const DRINK = /^(aperitivi|bevande|birre|vini|bollicine|caffetteria|amari)/;

/** Pierwsza kwota z zapisu ceny: „5,00 / 25,00" (kieliszek / butelka) → 5. */
export const firstPrice = (p?: string) => {
  const m = p?.match(/\d+(?:[.,]\d{1,2})?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
};

const has = (re: RegExp, it: MenuItem) => re.test(it.name) || (it.ing ?? []).some((t) => re.test(t));
export const isMeat = (c: MenuCategory, it: MenuItem) => /^carni/.test(c.id) || has(MEAT, it);
export const isFish = (c: MenuCategory, it: MenuItem) => /mare/.test(c.id) || has(FISH, it);
export const isHot = (_c: MenuCategory, it: MenuItem) => has(HOT, it);

export type Filters = { noMeat: boolean; noFish: boolean; hot: boolean; max: number; avoid: number[]; cheap: boolean; only: "" | "new" | "offer" };
export const NO_FILTERS: Filters = { noMeat: false, noFish: false, hot: false, max: 0, avoid: [], cheap: false, only: "" };
export const activeCount = (f: Filters) => Number(f.noMeat) + Number(f.noFish) + Number(f.hot) + Number(f.max > 0) + f.avoid.length + Number(f.cheap) + Number(f.only !== "");

export function passes(c: MenuCategory, it: MenuItem, f: Filters) {
  if (f.only && it.tag !== f.only) return false;
  if (f.noMeat && isMeat(c, it)) return false;
  if (f.noFish && isFish(c, it)) return false;
  if (f.hot && !isHot(c, it)) return false;
  if (f.max > 0) {
    const p = firstPrice(it.price);
    if (p === null || p > f.max) return false;
  }
  if (f.avoid.length) {
    // bez podanych alergenów nie zgadujemy: takie danie odpada
    if (!it.allergens?.length) return false;
    const a = effectiveAllergens(it.allergens, { name: it.name, ing: it.ing, categoryId: c.id, categoryTitle: c.title });
    if (f.avoid.some((n) => a.includes(n))) return false;
  }
  return true;
}
