import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Wiadomości od klientów (panel admina).
 * GET  → lista (najnowsze pierwsze)
 * POST → { action: "read"|"unread"|"delete", id }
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
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true, messages: data });
}

export async function POST(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { action, id } = await request.json();
  if (action === "read" || action === "unread") {
    const { error } = await db.from("messages").update({ read: action === "read" }).eq("id", id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }
  if (action === "delete") {
    const { error } = await db.from("messages").delete().eq("id", id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }
  return Response.json({ ok: false, error: "unknown-action" }, { status: 400 });
}
