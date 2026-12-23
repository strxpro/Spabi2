import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Recenzje (panel admina, service_role).
 * GET  -> lista wszystkich (takze niezatwierdzonych), najnowsze pierwsze
 * POST -> { action, id?, payload? }:
 *   approve | unapprove | delete   { id }
 *   update  { id, author, rating, body }
 *   add     { payload: { author, rating, body, source } }  (np. recenzja Google)
 */

export const dynamic = "force-dynamic";

function auth(request: Request) {
  const secret =
    new URL(request.url).searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  return isAuthorized(secret);
}

export async function GET(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data, error } = await db
    .from("reviews")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true, reviews: data });
}

export async function POST(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { action, id, payload } = await request.json();

  if (action === "approve" || action === "unapprove") {
    const { error } = await db.from("reviews").update({ approved: action === "approve" }).eq("id", id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (action === "delete") {
    const { error } = await db.from("reviews").delete().eq("id", id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (action === "update") {
    const row = {
      author: String(payload.author ?? "").slice(0, 60),
      rating: Math.min(5, Math.max(1, Number(payload.rating) || 5)),
      body: String(payload.body ?? "").slice(0, 1000),
    };
    const { error } = await db.from("reviews").update(row).eq("id", id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (action === "add") {
    const row = {
      author: String(payload.author ?? "").slice(0, 60),
      rating: Math.min(5, Math.max(1, Number(payload.rating) || 5)),
      body: String(payload.body ?? "").slice(0, 1000),
      source: payload.source === "google" ? "google" : "local",
      approved: true,
    };
    if (!row.author || !row.body) {
      return Response.json({ ok: false, error: "missing-fields" }, { status: 400 });
    }
    const { data, error } = await db.from("reviews").insert(row).select().single();
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true, review: data });
  }

  return Response.json({ ok: false, error: "unknown-action" }, { status: 400 });
}