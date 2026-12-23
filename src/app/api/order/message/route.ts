import { adminClient, isAuthorized } from "@/lib/adminServer";
import { renderMessageEmail } from "@/lib/emailTemplate";

/**
 * Wiadomość od kuchni do klienta (napisana po WŁOSKU) → tłumaczona na język
 * klienta i zwracana jako gotowy e-mail (to/subject/html) dla Make.
 *
 * GET /api/order/message?code=48213&text=Ciao...&secret=SECRET
 *   code:   numer zamówienia (dociąga e-mail + język klienta z bazy)
 *   text:   treść po włosku
 *   secret: ORDER_ADMIN_SECRET
 * Zwraca: { ok, to, subject, html, lang, code }
 */
export const dynamic = "force-dynamic";

async function translate(text: string, to: string): Promise<string> {
  if (to === "it" || !text) return text;
  try {
    const url =
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=it&tl=" +
      encodeURIComponent(to) +
      "&dt=t&q=" +
      encodeURIComponent(text.slice(0, 1500));
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
    if (!r.ok) return text;
    const data = (await r.json()) as unknown;
    let out = "";
    if (Array.isArray(data) && Array.isArray(data[0])) {
      for (const seg of data[0] as unknown[]) {
        if (Array.isArray(seg) && typeof seg[0] === "string") out += seg[0];
      }
    }
    return out || text;
  } catch {
    return text;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const code = url.searchParams.get("code") ?? "";
  const text = url.searchParams.get("text") ?? "";
  // ZAWSZE zwracamy ten sam kształt (to/subject/html/lang/code), żeby Make
  // widział pola do zmapowania nawet przy pominięciu. Pusty adres = w Make
  // ustaw filtr „to Exists” przed modułem Email (nie wyśle pustego maila).
  if (!code || !text) {
    return Response.json({ ok: true, skipped: true, to: null, subject: null, html: null, lang: null, code: code || null });
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data } = await db.from("orders").select("email, lang").eq("code", code).limit(1);
  const row = data?.[0] as { email?: string; lang?: string } | undefined;
  const lang = row?.lang ?? "en";

  const translated = await translate(text, lang);
  const { subject, html } = renderMessageEmail(lang, translated, code);

  // Zapisz wiadomość także w czacie admina (wątek klienta) — żeby wszystko było
  // w jednym miejscu: to, co pisze kuchnia z Telegrama, ląduje na czacie jako
  // wiadomość wychodząca. Odpowiedzi klienta (IMAP → /api/chat/inbound) trafiają
  // do tego samego wątku (klucz = email). Trigger w bazie odpala realtime.
  if (row?.email) {
    try {
      const { data: conv } = await db.from("conversations").select("id").eq("email", row.email).limit(1);
      let convId = (conv?.[0] as { id?: number } | undefined)?.id;
      if (!convId) {
        const { data: created } = await db
          .from("conversations")
          .insert({ email: row.email, code, lang, last_message_at: new Date().toISOString(), unread: 0 })
          .select("id")
          .single();
        convId = (created as { id?: number } | null)?.id;
      }
      if (convId) {
        await db.from("chat_messages").insert({
          conversation_id: convId,
          direction: "out",
          body_original: translated, // w języku klienta
          body_it: text, // oryginał kuchni (IT)
          read: true,
        });
        await db.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", convId);
      }
    } catch {
      /* czat opcjonalny — brak tabel nie blokuje wysyłki maila */
    }
  }

  return Response.json({ ok: true, skipped: false, to: row?.email ?? null, subject, html, lang, code });
}
