import { effectiveAllergens } from "./allergens";
import { DRINK, firstPrice, isFish, isMeat } from "./dietary";
import type { MenuCategory, MenuItem } from "./menuData";

/**
 * „Ile masz głodu?" — układa propozycję z ŻYWEGO menu (tego z bazy),
 * więc nigdy nie poleci dania, którego dziś nie ma.
 */
export type Who = "solo" | "pair" | "family";
/** Na co jest ochota. „veg" to też bez ryb. */
export type Taste = "any" | "pizza" | "meat" | "fish" | "veg";
export type Pick = { cat: string; item: MenuItem };
export type Line = Pick & { qty: number; /** czym można zastąpić to jedno danie */ alts: Pick[] };
export type Plan = { lines: Line[]; people: number; sum: number };

export const PEOPLE: Record<Who, number> = { solo: 1, pair: 2, family: 4 };

const KIDS = /margherita|patatosa|gormiti|cotoletta di pollo|nuggets/i;

export function plan(menu: MenuCategory[], level: number, who: Who, f: { taste: Taste; noMilk: boolean }, seed: number, swaps: number[] = []): Plan {
  const n = PEOPLE[who];
  const ok = (cat: MenuCategory, it: MenuItem) => {
    if (firstPrice(it.price) === null) return false;
    if (DRINK.test(cat.id)) return true;
    if (f.taste === "veg" && (isMeat(cat, it) || isFish(cat, it))) return false;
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
  const add = (src: Pick[], qty = 1) => {
    const free = src.filter((s) => !lines.some((l) => l.item.name === s.item.name && l.cat === s.cat));
    if (!free.length) return false;
    salt++;
    const pick = free[(seed * 11 + salt * 5 + seed * salt) % free.length];
    lines.push({ ...pick, qty, alts: free });
    return true;
  };

  const share = Math.ceil(n / 2);
  const fits = (cat: string, re: (c: MenuCategory, it: MenuItem) => boolean) => (p: Pick) => cat.split(" ").includes(p.cat) && re({ id: p.cat, title: "", items: [] }, p.item);
  const every = () => pool(menu.map((c) => c.id));
  /** Przekąski i przystawki też pod ochotę, o ile jest z czego wybrać. */
  const lean = (list: Pick[]) => {
    const w = f.taste === "meat" || f.taste === "fish" ? list.filter((p) => fits(p.cat, f.taste === "meat" ? isMeat : isFish)(p)) : [];
    return w.length ? w : list;
  };
  const bites = () => lean(pool(["sfiziosita-fritte"]));
  const starters = () => lean(pool(["antipasti-terra", "antipasti-mare", "antipasti-di-mare"]));
  /** Ochota na coś konkretnego: przy małym głodzie tańsze dania, przy dużym cała karta. */
  const wish = (l: number): Pick[] => {
    const cheap = (list: Pick[]) => (l > 2 ? list : list.filter((p) => firstPrice(p.item.price)! <= 12));
    const pizze = "pizze-classiche pizze-bianche pizze-speciali calzoni";
    const list =
      f.taste === "pizza"
        ? every().filter(fits(l === 2 ? "pizze-classiche" : l === 3 ? "pizze-classiche pizze-bianche calzoni" : pizze, () => true))
        : f.taste === "meat"
          ? every().filter(fits(l === 2 ? "carni-fritte pizze-classiche focacce" : "carni-classiche carni-speciali carni-fritte", isMeat))
          : f.taste === "fish"
            ? every().filter(fits(`${pizze} primi insalatone focacce`, isFish))
            : [];
    const some = cheap(list);
    return some.length ? some : list;
  };
  const mains = (l: number): Pick[] => {
    const w = wish(l);
    return w.length ? w : usual(l);
  };
  const usual = (l: number) =>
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

  // „zmień tylko to danie": reszta zamówienia zostaje na miejscu
  swaps.forEach((k, i) => {
    const l = lines[i];
    if (!k || !l) return;
    const left = l.alts.filter((a) => a.item.name === l.item.name || !lines.some((o) => o.cat === a.cat && o.item.name === a.item.name));
    const at = left.findIndex((a) => a.cat === l.cat && a.item.name === l.item.name);
    Object.assign(l, left[(at + k) % left.length]);
  });

  const sum = lines.reduce((s, l) => s + (firstPrice(l.item.price) ?? 0) * l.qty, 0);
  return { lines, people: n, sum };
}
