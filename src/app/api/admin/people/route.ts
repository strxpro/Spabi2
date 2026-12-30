import { adminClient, isAuthorized } from "@/lib/adminServer";
import { str } from "@/lib/guest/core";
import { listPeople, replyByMail, replyGuest, timeline } from "@/lib/people";

/**
 * GET            → wszyscy ludzie, najświeżsi na górze
 * GET ?key=…     → jedna osoba z całą historią (i oznacza jako przeczytane)
 * POST { action: "reply"|"human"|"note"|"block"|"unblock"|"delete", key, … }
 */
export const dynamic = "force-dynamic";

const no = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return no("Unauthorized", 401);
  const db = adminClient();
  if (!db) return no("no-service-key", 500);
  const people = await listPeople(db);
  const key = new URL(request.url).searchParams.get("key");
  if (!key) return Response.json({ ok: true, people: people.slice(0, 500) });
  const p = people.find((x) => x.key === key);
  if (!p) return no("not-found", 404);
  const lines = await timeline(db, p);
  if (p.unread) {
    const msgs = lines.filter((l) => l.kind === "message" && l.unread).map((l) => Number(l.ref));
    await Promise.all([
      p.chat ? db.from("guest_chats").update({ unread: 0 }).eq("id", p.chat) : null,
      msgs.length ? db.from("messages").update({ read: true }).in("id", msgs) : null,
      p.email ? db.from("conversations").update({ unread: 0 }).eq("email", p.email.toLowerCase()) : null,
    ]);
  }
  return Response.json({ ok: true, person: p, lines });
}

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return no("Unauthorized", 401);
  const db = adminClient();
  if (!db) return no("no-service-key", 500);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const key = str(b.key, 160);
  const p = (await listPeople(db)).find((x) => x.key === key);
  if (!p) return no("not-found", 404);
  const origin = new URL(request.url).origin;
  let err = "";
  switch (b.action) {
    case "reply": {
      const text = str(b.text, 2000);
      if (p.chat && b.by !== "mail") err = await replyGuest(db, origin, p.chat, text);
      else if (p.email) err = await replyByMail(db, origin, p.email, text, p.name, p.lang);
      else err = "nessun modo per rispondere: chiama";
      break;
    }
    case "human":
      if (p.chat) err = (await db.from("guest_chats").update({ human: b.on === true }).eq("id", p.chat)).error?.message ?? "";
      break;
    case "note":
      err = (await db.from("guest_notes").upsert({ guest_key: key.toLowerCase(), note: str(b.note, 1000), updated_at: new Date().toISOString() }, { onConflict: "guest_key" })).error?.message ?? "";
      break;
    case "block":
      if (!p.email && !p.phone) err = "servono e-mail o telefono";
      else err = (await db.from("blocked_guests").insert({ email: p.email, phone: p.phone, name: p.name, reason: null })).error?.message ?? "";
      break;
    case "unblock":
      if (p.email) await db.from("blocked_guests").delete().ilike("email", p.email);
      if (p.phone) await db.from("blocked_guests").delete().eq("phone", p.phone);
      break;
    case "delete":
      // prawo do bycia zapomnianym: rozmowy, wiadomości i zapis na newsletter (zamówienia zostają, wymaga ich księgowość)
      if (p.chat) await db.from("guest_chat_lines").delete().eq("chat_id", p.chat);
      if (p.chat) await db.from("guest_chats").delete().eq("id", p.chat);
      if (p.email) {
        const { data } = await db.from("guest_chats").select("id").eq("email", p.email.toLowerCase());
        for (const c of (data ?? []) as { id: string }[]) {
          await db.from("guest_chat_lines").delete().eq("chat_id", c.id);
          await db.from("guest_chats").delete().eq("id", c.id);
        }
        await db.from("messages").delete().ilike("email", p.email);
        await db.from("subscribers").delete().eq("email", p.email.toLowerCase());
      }
      if (key.startsWith("msg:")) await db.from("messages").delete().eq("id", Number(key.slice(4)));
      else if (p.phone && !p.email) await db.from("messages").delete().eq("phone", p.phone);
      break;
    default:
      return no("unknown-action");
  }
  return err ? no(err, 500) : Response.json({ ok: true });
}
