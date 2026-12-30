import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dishSlug, hasFile } from "./dishPhotos";
import { ING } from "./ingredients";
import { MENU, type MenuItem } from "./menuData";

/**
 * ZDJĘCIE DLA NOWEGO DANIA, gdy właściciel nie doda własnego.
 * 1. Najbliższe danie z karty: ta sama grupa i najwięcej wspólnych składników.
 * 2. Pizza dostaje jeszcze brakujące dodatki: prawdziwe sfotografowane składniki układane na cieście z cieniem.
 * To zdjęcie poglądowe, tak samo oznaczone jak reszta. Własne zdjęcie zawsze je zastępuje.
 */
const family = (cat: string) =>
  /^(pizz|calz)/.test(cat) ? "pizza" : /^(antipast|sfizi|fritt|contorn|insalat)/.test(cat) ? "start" : /^(dessert|dolc|gelat)/.test(cat) ? "sweet" : /^(aperitiv|bevand|bibit|birr|vin|bollicin|caff|amar|digest|cocktail)/.test(cat) ? "drink" : "kitchen";

/** Składnik z karty → sfotografowany dodatek (public/img/tavola), ile sztuk i jak duży (część średnicy pizzy). */
const TOP: [RegExp, string, number, number][] = [
  [/fungh|champignon|porcin/, "mushroom", 7, 0.15],
  [/oliv(e|a)(?!-extra|.*vergine|o)/, "olive", 8, 0.075],
  [/salam|spianata|pepperoni|ventricina|salsicc/, "salami", 7, 0.17],
  [/peperoncin|piccant|nduja|chili|chilli/, "chili", 5, 0.15],
  [/pomodorin|ciliegin|datterin/, "tomato-cut", 7, 0.12],
  [/bufala|burrata|stracciatella|mozzarella-di/, "mozzarella", 6, 0.16],
  [/basilic|rucola|rughetta/, "basil", 7, 0.13],
];

const words = (it: Pick<MenuItem, "name" | "ing">) =>
  new Set([...(it.ing ?? []), it.name].join(" ").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !/^(pizza|della|dello|delle|degli|alla|allo|con|extra|vergine|oliva|olio)$/.test(w)));

function nearest(cat: string, it: Pick<MenuItem, "name" | "ing">): { file: string; ing: string[] } | null {
  const own = hasFile(dishSlug(it.name));
  if (own) return { file: own, ing: it.ing ?? [] };
  const f = family(cat);
  const mine = words(it);
  let best: { file: string; ing: string[]; n: number } | null = null;
  for (const c of MENU) {
    if (family(c.id) !== f || /^(aggiunt|sostituz)/.test(c.id)) continue;
    for (const x of c.items) {
      const file = hasFile(dishSlug(x.name));
      if (!file) continue;
      const w = words(x);
      let common = 0;
      for (const k of mine) if (w.has(k)) common++;
      const n = common / (mine.size + w.size - common || 1) + (c.id === cat ? 0.05 : 0);
      if (!best || n > best.n) best = { file, ing: x.ing ?? [], n };
    }
  }
  // poza pizzą bez żadnego wspólnego składnika lepiej pusty talerz niż przypadkowe danie
  if (!best || (best.n < 0.09 && f !== "pizza")) return null;
  return best.n < 0.09 ? { file: "margherita", ing: ["pomodoro", "mozzarella", "basilico"] } : best;
}

/** Ten sam układ za każdym razem dla tej samej nazwy. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

async function bytes(origin: string, path: string): Promise<Buffer> {
  const r = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

export async function autoPhoto(db: SupabaseClient, origin: string, cat: string, it: Pick<MenuItem, "name" | "ing">): Promise<string | null> {
  const base = nearest(cat, it);
  if (!base) return null;
  const plain = `/img/dish/${base.file}.webp`;
  if (family(cat) !== "pizza" || hasFile(dishSlug(it.name))) return plain;
  const text = (l: string[]) => l.map((k) => `${k} ${ING[k]?.it ?? ""}`).join(" | ").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const mine = text(it.ing ?? []);
  const has = text(base.ing);
  const extra = TOP.filter(([re]) => re.test(mine) && !re.test(has)).slice(0, 3);
  if (!extra.length) return plain;
  try {
    const { default: sharp } = await import("sharp");
    const S = 480;
    const R = rng(it.name);
    const layers: { input: Buffer; left: number; top: number }[] = [];
    const spots: [number, number][] = [];
    const place = (r: number): [number, number] => {
      for (let i = 0; i < 60; i++) {
        const a = R() * Math.PI * 2;
        const d = Math.sqrt(R()) * S * 0.335;
        const p: [number, number] = [S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d];
        if (spots.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > r * (i < 40 ? 1.15 : 0.8))) return p;
      }
      return [S / 2 + (R() - 0.5) * S * 0.6, S / 2 + (R() - 0.5) * S * 0.6];
    };
    for (const [, file, n, size] of extra) {
      const src = await bytes(origin, `/img/tavola/${file}.webp`);
      const count = Math.max(4, Math.round(n / (extra.length > 1 ? 1.35 : 1)));
      for (let i = 0; i < count; i++) {
        const px = Math.round(S * size * (0.88 + R() * 0.26));
        const [x, y] = place(px);
        spots.push([x, y]);
        const img = await sharp(src).resize(px, px, { fit: "inside" }).rotate(Math.round(R() * 360), { background: "#0000" }).png().toBuffer({ resolveWithObject: true });
        const { width: w, height: h } = img.info;
        // cień dodatku na serze: jego własny obrys, rozmyty i przesunięty
        const alpha = await sharp(img.data).ensureAlpha().extractChannel(3).blur(3).linear(0.55, 0).toBuffer();
        const shade = await sharp({ create: { width: w, height: h, channels: 3, background: "#2a0c04" } }).joinChannel(alpha).png().toBuffer();
        const left = Math.round(x - w / 2);
        const top = Math.round(y - h / 2);
        layers.push({ input: shade, left: left + 1, top: top + 5 }, { input: img.data, left, top });
      }
    }
    const out = await sharp(await bytes(origin, plain)).resize(S, S).composite(layers).webp({ quality: 88, alphaQuality: 92 }).toBuffer();
    const key = `sito/auto-${dishSlug(it.name).slice(0, 40)}-${Date.now().toString(36)}.webp`;
    const up = await db.storage.from("media").upload(key, new Uint8Array(out), { contentType: "image/webp", cacheControl: "31536000" });
    if (up.error) return plain;
    return db.storage.from("media").getPublicUrl(key).data.publicUrl;
  } catch (e) {
    console.error("[autoPhoto]", e);
    return plain;
  }
}
