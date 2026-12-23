import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Oznacz konwersację jako przeczytaną (WhatsApp-style po otwarciu wątku).
 * POST { email } + x-admin-secret.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  let email = "";
  try {
    const b = (await request.json()) as { email?: string };
    email = String(b.email ?? "").trim().toLowerCase();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!email) return Response.json({ ok: false, error: "missing-params" }, { status: 400 });

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data: cData } = await db.from("conversations").select("id").eq("email", email).limit(1);
  const conv = cData?.[0] as { id: number } | undefined;
  if (!conv) return Response.json({ ok: false, error: "not-found" }, { status: 404 });

  await db.from("chat_messages").update({ read: true }).eq("conversation_id", conv.id).eq("direction", "in");
  await db.from("conversations").update({ unread: 0 }).eq("id", conv.id);

  return Response.json({ ok: true, unread: 0 });
}
