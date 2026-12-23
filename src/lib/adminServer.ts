import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./supabaseConfig";

/**
 * Pomocnicy TYLKO serwerowi (route handlers).
 * Używają klucza service_role (omija RLS) — nigdy nie trafia do przeglądarki.
 */

export function adminClient(): SupabaseClient | null {
  const url = SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Zgodność z sekretem z ORDER_ADMIN_SECRET (chroni endpointy zaplecza). */
export function isAuthorized(secret: string | null): boolean {
  const expected = process.env.ORDER_ADMIN_SECRET;
  return Boolean(expected) && secret === expected;
}

/**
 * Sekret SUPER PANELU dewelopera (/strx). Osobna zmienna DEV_PANEL_SECRET;
 * gdy nieustawiona — działa hasło panelu admina (ORDER_ADMIN_SECRET).
 */
export function isDevAuthorized(secret: string | null): boolean {
  const dev = process.env.DEV_PANEL_SECRET;
  if (dev) return secret === dev;
  return isAuthorized(secret);
}
