import { adminClient, isAuthorized, isDevAuthorized } from "@/lib/adminServer";
import { cleanReport } from "@/lib/report";

/**
 * Ustawienia strony z panelu admina / super panelu (tabela site_settings,
 * service_role).
 * GET  → { ok, settings: { ordering_enabled, construction_gate, … } }
 * POST → { key, value } — zapis (tylko klucze z whitelisty, z walidacją typu)
 *
 * Obsługiwane klucze:
 *  • ordering_enabled  (bool)  — cała ścieżka „Ordina & Ritira",
 *  • construction_gate (bool)  — bramka „strona w budowie",
 *  • gallery_enabled   (bool)  — karuzela ze zdjęciami na stronie głównej,
 *  • gallery_photos    (string[]) — adresy zdjęć do tej karuzeli.
 * Stronę obsługuje anon klient (odczyt), zapis wyłącznie tym endpointem.
 */

export const dynamic = "force-dynamic";

/** Flagi boolowskie, które wolno zapisywać z panelu. */
const ALLOWED_FLAGS = new Set([
  "ordering_enabled",
  "construction_gate",
  "gallery_enabled",
  "reports_enabled",
  "notifications_enabled",
]);

/** Klucze z listą adresów zdjęć (tablica stringów). */
const ALLOWED_URL_LISTS = new Set(["gallery_photos"]);

/** Maksymalna liczba zdjęć w galerii — zapora przed wklejeniem setek adresów. */
const MAX_URLS = 24;

/**
 * Sprawdza i normalizuje wartość pod dany klucz.
 * Zwraca `{ ok: false }`, gdy klucz jest nieznany albo wartość ma zły typ.
 */
function validate(key: string, value: unknown): { ok: true; value: unknown } | { ok: false } {
  if (ALLOWED_FLAGS.has(key)) {
    return typeof value === "boolean" ? { ok: true, value } : { ok: false };
  }
  if (ALLOWED_URL_LISTS.has(key)) {
    if (!Array.isArray(value)) return { ok: false };
    const urls = value
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim())
      .filter((v) => v.length > 0 && v.length <= 500)
      // tylko ścieżki lokalne (/public) albo https — bez javascript:, data: itp.
      .filter((v) => v.startsWith("/") || v.startsWith("https://"))
      .slice(0, MAX_URLS);
    return { ok: true, value: urls };
  }
  // raport: dni, godzina i zawartość
  if (key === "report") return { ok: true, value: cleanReport(value) };
  return { ok: false };
}

function auth(request: Request) {
  const secret =
    new URL(request.url).searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  // dostęp ma admin (/admin) ORAZ super panel dewelopera (/strx)
  return isAuthorized(secret) || isDevAuthorized(secret);
}

export async function GET(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data, error } = await db.from("site_settings").select("key,value");
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  const settings: Record<string, unknown> = {};
  for (const row of data ?? []) settings[row.key] = row.value;
  return Response.json({ ok: true, settings });
}

export async function POST(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { key, value } = await request.json();
  const checked = validate(String(key), value);
  if (!checked.ok) {
    return Response.json({ ok: false, error: "unknown-key" }, { status: 400 });
  }

  const { error } = await db
    .from("site_settings")
    .upsert({ key, value: checked.value, updated_at: new Date().toISOString() });
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
