import { effectiveAllergens } from "./allergens";
import type { MenuCategory, MenuItem } from "./menuData";

/**
 * „Ile masz głodu?" — układa propozycję z ŻYWEGO menu (tego z bazy),
 * więc nigdy nie poleci dania, którego dziś nie ma.
 */
export type Who = "solo" | "pair" | "family";
export type Line = { cat: string; item: MenuItem; qty: number };
export type Plan = { lines: Line[]; people: number; sum: number };

export const PEOPLE: Record<Who, number> = { solo: 1, pair: 2, family: 4 };

const MEAT =
  /prosciutto|salsicc|wurstel|pancetta|bacon|speck|cavallo|hamburger|cotoletta|pollo|carne|ragu|salumi|nduja|manzo|maiale|capocollo|entrecote|costata|picanha|diaframma|scottona|parasangue|ascolana|lasagna|nuggets|suppl|completa|sentimento|cinghiale|taglierino|horse|burger|\bpig\b|milano|\btris\b|\brico\b/i;
const DRINK = /^(aperitivi|bevande|birre|vini|bollicine|caffetteria|amari)/;
const KIDS = /margherita|patatosa|gormiti|cotoletta di pollo|nuggets/i;

/** Pierwsza kwota z zapisu ceny: „5,00 / 25,00" (kieliszek / butelka) → 5. */
export const firstPrice = (p?: string) => {
  const m = p?.match(/\d+(?:[.,]\d{1,2})?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
};

export function plan(menu: MenuCategory[], level: number, who: Who, f: { noMeat: boolean; noMilk: boolean }, seed: number): Plan {
  const n = PEOPLE[who];
  const ok = (cat: MenuCategory, it: MenuItem) => {
    if (firstPrice(it.price) === null) return false;
    if (DRINK.test(cat.id)) return true;
    if (f.noMeat && (MEAT.test(it.name) || (it.ing ?? []).some((t) => MEAT.test(t)) || /^carni/.test(cat.id))) return false;
    if (f.noMilk) {
      // bez podanych alergenów nie zgadujemy: takie danie odpada
      if (!it.allergens?.length) return false;
      if (effectiveAllergens(it.allergens, { name: it.name, ing: it.ing, categoryId: cat.id }).includes(7)) return false;
    }
    return true;
  };
  const pool = (ids: string[], max = Infinity, only?: RegExp) =>
    menu
      .filter((c) => ids.includes(c.id))
      .flatMap((c) => c.items.filter((it) => ok(c, it) && firstPrice(it.price)! <= max && (!only || only.test(it.name))).map((item) => ({ cat: c.id, item })));

  const lines: Line[] = [];
  let salt = 0;
  const add = (src: { cat: string; item: MenuItem }[], qty = 1) => {
    const free = src.filter((s) => !lines.some((l) => l.item.name === s.item.name && l.cat === s.cat));
    if (!free.length) return false;
    salt++;
    const pick = free[(seed * 11 + salt * 5 + seed * salt) % free.length];
    lines.push({ ...pick, qty });
    return true;
  };

  const share = Math.ceil(n / 2);
  const bites = () => pool(["sfiziosita-fritte"]);
  const starters = () => pool(["antipasti-terra", "antipasti-mare", "antipasti-di-mare"]);
  const mains = (l: number) =>
    l === 2
      ? pool(["pizze-classiche", "focacce", "insalatone"], 12)
      : l === 3
        ? pool(["pizze-classiche", "pizze-bianche", "calzoni", "primi"])
        : l === 4
          ? pool(["pizze-speciali", "pizze-bianche", "calzoni"])
          : pool(["pizze-speciali", "carni-speciali", "carni-classiche", "calzoni"]);

  if (level === 1) for (let i = 0; i < Math.max(1, share); i++) add(bites());
  if (level === 4) for (let i = 0; i < share; i++) add(bites());
  if (level === 5) {
    if (!add(starters())) add(bites());
    if (who === "family") add(bites());
  }
  if (level >= 2) {
    const adults = who === "family" ? 2 : n;
    for (let i = 0; i < adults; i++) if (!add(mains(level))) add(mains(3));
    if (who === "family") {
      const kids = pool(["pizze-classiche", "carni-fritte", "sfiziosita-fritte"], 12, KIDS);
      for (let i = 0; i < 2; i++) if (!add(kids)) add(mains(2));
    }
    if (level === 5 && lines.some((l) => l.cat.startsWith("carni"))) add(pool(["contorni"]));
  }
  if (!lines.length) return { lines: [], people: n, sum: 0 };

  if (level === 5) add(pool(["dessert", "gelati"], Infinity, /^(?!.*vodka)/i), n);
  if (who === "family") {
    add(pool(["bevande"], 2, /acqua/i), 2);
    add(pool(["bevande"], 9, /cola|fanta|sprite|tè/i), 2);
  } else if (who === "pair") add(pool(seed % 2 ? ["vini-bianchi", "vini-rossi"] : ["birre-artigianali"]), 2);
  else add(pool(level <= 2 ? ["bevande"] : ["bevande", "birre"]), 1);

  const sum = lines.reduce((s, l) => s + (firstPrice(l.item.price) ?? 0) * l.qty, 0);
  return { lines, people: n, sum };
}
