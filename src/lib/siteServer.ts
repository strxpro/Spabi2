import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { adminPassword } from "./adminServer";
import { readState } from "./demo/store";
import { DEMO, PREVIEW, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabaseConfig";
import { FALLBACK, toState, type DbCat, type DbItem, type DbSetting, type SiteState } from "./site";

/** Dane strony po stronie serwera: Google i gość dostają gotowe menu bez czekania na JS. */
export const loadSite = cache(async (): Promise<SiteState> => {
  if (PREVIEW) return FALLBACK;
  if (DEMO) {
    const { t } = await readState().catch(() => ({ t: {} as Record<string, never[]> }));
    const by = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;
    return toState(
      (t.site_settings ?? null) as DbSetting[] | null,
      t.menu_categories ? [...(t.menu_categories as unknown as DbCat[])].sort(by) : null,
      t.menu_items ? [...(t.menu_items as unknown as DbItem[])].sort(by) : null
    );
  }
  const get = async <T,>(q: string, revalidate: number): Promise<T | null> => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, {
        headers: { apikey: SUPABASE_PUBLIC_KEY },
        signal: AbortSignal.timeout(3500),
        ...(revalidate ? { next: { revalidate } } : { cache: "no-store" as const }),
      });
      return r.ok ? ((await r.json()) as T) : null;
    } catch {
      return null; // baza chwilowo nie odpowiada → wbudowana karta, strona działa dalej
    }
  };
  const [settings, cats, items] = await Promise.all([
    get<DbSetting[]>("site_settings?select=key,value", 0), // blokada strony musi działać od razu
    get<DbCat[]>("menu_categories?select=*&order=sort", 30),
    get<DbItem[]>("menu_items?select=*&order=sort", 30),
  ]);
  return toState(settings, cats, items);
});

export const GATE_COOKIE = "spabi-gate";

/** Hasło bramki = hasło panelu. Sprawdzane WYŁĄCZNIE na serwerze, nigdy nie trafia do przeglądarki. */
const gateSecret = () => process.env.SITE_GATE_PASSWORD || adminPassword();
export const gateToken = () => {
  const s = gateSecret();
  return s ? createHash("sha256").update(`spabi-gate:${s}`).digest("hex") : "";
};
const same = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};
export const gatePasswordOk = (p: string) => Boolean(gateSecret()) && same(p, gateSecret());
export const gateCookieOk = (v: string | undefined) => Boolean(v) && Boolean(gateToken()) && same(v!, gateToken());
