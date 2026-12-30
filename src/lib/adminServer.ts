import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { timingSafeEqual, createHash } from "node:crypto";
import { demoFetch } from "./demo/rest";
import { DEMO, SUPABASE_URL } from "./supabaseConfig";

/**
 * Pomocnicy TYLKO serwerowi (route handlers).
 * Używają klucza service_role (omija RLS) — nigdy nie trafia do przeglądarki.
 */

export function adminClient(): SupabaseClient | null {
  if (DEMO) {
    const db = createClient("https://demo.invalid", "demo", { auth: { persistSession: false }, global: { fetch: demoFetch as typeof fetch } });
    // zdjęcia z prywatnego magazynu podaje sama strona
    const from = db.storage.from.bind(db.storage);
    db.storage.from = (b: string) => {
      const s = from(b);
      s.getPublicUrl = (key: string) => ({ data: { publicUrl: `/api/demo/media/${key}` } });
      return s;
    };
    return db;
  }
  const url = SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Zgodność z sekretem z ORDER_ADMIN_SECRET (chroni endpointy zaplecza). */
export function isAuthorized(secret: string | null): boolean {
  const expected = adminPassword();
  if (!expected || !secret) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(secret), h(expected)) || timingSafeEqual(h(secret), h(adminSession()));
}

/** Hasło panelu. Demo ma proste „123", bo nie ma tam prawdziwych danych; na żywo musi być ustawione na serwerze. */
export const adminPassword = () => process.env.ORDER_ADMIN_SECRET || (DEMO ? "123" : "");
/** Klucz sesji dla wejścia z Telegrama: panel nigdy nie dostaje wtedy samego hasła. */
export const adminSession = () => createHash("sha256").update(`spabi-session:${adminPassword()}`).digest("hex");

/**
 * Sekret SUPER PANELU dewelopera (/strx). Osobna zmienna DEV_PANEL_SECRET;
 * gdy nieustawiona — działa hasło panelu admina (ORDER_ADMIN_SECRET).
 */
export function isDevAuthorized(secret: string | null): boolean {
  const dev = process.env.DEV_PANEL_SECRET;
  if (dev) return secret === dev;
  return isAuthorized(secret);
}
