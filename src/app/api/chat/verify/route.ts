import { after } from "next/server";
import { adminClient } from "@/lib/adminServer";
import { bump, checkCode, EMAIL, str, tooFast } from "@/lib/guest/core";

/**
 * Kod z e-maila. Jeśli ten adres już kiedyś z nami pisał, bieżąca rozmowa dokleja się do tamtej:
 * gość widzi całą historię, a lokal ma jednego klienta zamiast dwóch.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (tooFast(request, "verify", 12)) return Response.json({ ok: false, error: "slow" }, { status: 429 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-db" }, { status: 503 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = str(b.email, 120).toLowerCase();
  if (!EMAIL.test(email) || !(await checkCode(db, email, str(b.code, 12)))) return Response.json({ ok: false, error: "code" }, { status: 400 });
  const token = str(request.headers.get("x-chat"), 60);
  const { data: mine } = await db.from("guest_chats").select("id,token,msgs,unread,lang").eq("token", token).limit(1);
  const cur = mine?.[0] as { id: string; token: string; msgs: number; unread: number; lang: string } | undefined;
  if (!cur) return Response.json({ ok: false, error: "no-chat" }, { status: 404 });
  const { data: before } = await db.from("guest_chats").select("id,token,msgs,unread").eq("email", email).not("verified_at", "is", null).neq("id", cur.id).order("last_at", { ascending: false }).limit(1);
  const old = before?.[0] as { id: string; token: string; msgs: number; unread: number } | undefined;
  const now = new Date().toISOString();
  after(() => bump(db, ["chat:mail"]).catch(() => {}));
  if (old) {
    const move = await db.from("guest_chat_lines").update({ chat_id: old.id }).eq("chat_id", cur.id);
    if (!move.error) {
      await db.from("guest_chats").update({ msgs: old.msgs + cur.msgs, unread: old.unread + cur.unread, lang: cur.lang, last_at: now }).eq("id", old.id);
      await db.from("guest_chats").delete().eq("id", cur.id);
      return Response.json({ ok: true, token: old.token, back: true });
    }
  }
  await db.from("guest_chats").update({ email, verified_at: now, last_at: now }).eq("id", cur.id);
  return Response.json({ ok: true, token: cur.token, back: false });
}
