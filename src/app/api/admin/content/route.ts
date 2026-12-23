import { adminClient, isAuthorized, isDevAuthorized } from "@/lib/adminServer";
import { patchContent, readContent, translateAll, undoContent } from "@/lib/contentStore";
import { isLocale } from "@/i18n/config";

/**
 * Treści strony (teksty, godziny, przyciski, kolory, zdjęcia, sekcje).
 * GET  → { content }
 * POST { patch }            → scala i zapisuje (null = wróć do wartości domyślnej)
 * POST { undo: true }       → cofa ostatni zapis
 * POST { translate, from }  → ten sam tekst w sześciu językach, bez zapisu
 */
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const auth = (r: Request) => {
  const s = r.headers.get("x-admin-secret");
  return isAuthorized(s) || isDevAuthorized(s);
};

export async function GET(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  return Response.json({ ok: true, content: await readContent(db) });
}

export async function POST(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const b = (await request.json().catch(() => ({}))) as { patch?: unknown; undo?: boolean; translate?: string; from?: string };
  if (typeof b.translate === "string") {
    const from = b.from && isLocale(b.from) ? b.from : "it";
    return Response.json({ ok: true, texts: await translateAll(b.translate.slice(0, 2000), from) });
  }
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  if (!b.undo && (typeof b.patch !== "object" || b.patch === null || Array.isArray(b.patch))) {
    return Response.json({ ok: false, error: "bad-patch" }, { status: 400 });
  }
  const res = b.undo ? await undoContent(db) : await patchContent(db, b.patch as Record<string, unknown>);
  if (res.error) return Response.json({ ok: false, error: res.error, content: res.content }, { status: 500 });
  return Response.json({ ok: true, content: res.content });
}
