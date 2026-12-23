import { dispatch } from "@/lib/dispatch";
import { adminClient, isAuthorized } from "@/lib/adminServer";
import { translateToItalian } from "@/lib/chatTranslate";
import { normalizeLang } from "@/lib/chatLang";

/**
 * Wiadomość PRZYCHODZĄCA od klienta (Make IMAP OVH → tu).
 * POST { from, text, name? } + ?secret=ORDER_ADMIN_SECRET (albo x-admin-secret).
 * Znajduje/zakłada konwersację (klucz = e-mail), tłumaczy na włoski, zapisuje
 * jako nieprzeczytaną, zwiększa licznik i odpala alert Make (Telegram+WhatsApp).
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  let from = "";
  let text = "";
  let name: string | null = null;
  try {
    // JSON albo form-urlencoded (Make wysyła urlencoded — odporne na cudzysłowy
    // i nowe linie w treści maili, których JSON-string nie przeżywa)
    const ct = request.headers.get("content-type") ?? "";
    let b: { from?: string; text?: string; name?: string };
    if (ct.includes("application/x-www-form-urlencoded") || ct.includes("multipart/form-data")) {
      const fd = await request.formData();
      b = {
        from: String(fd.get("from") ?? ""),
        text: String(fd.get("text") ?? ""),
        name: fd.get("name") ? String(fd.get("name")) : undefined,
      };
    } else {
      b = (await request.json()) as typeof b;
    }
    from = String(b.from ?? "").trim().toLowerCase();
    text = String(b.text ?? "").trim();
    name = b.name ? String(b.name).trim() : null;
  } catch {
    return Response.json({ ok: false, error: "bad-body" }, { status: 400 });
  }
  if (!EMAIL_RE.test(from) || !text) return Response.json({ ok: false, error: "missing-params" }, { status: 400 });

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  // tłumaczenie na włoski (dla obsługi) — fallback: oryginał
  const { it, detected } = await translateToItalian(text);

  // znajdź konwersację
  const { data: existing } = await db.from("conversations").select("*").eq("email", from).limit(1);
  let conv = existing?.[0] as
    | { id: number; email: string; lang: string; unread: number }
    | undefined;

  if (!conv) {
    // dociągnij dane z orders (jeśli klient ma zamówienie)
    const { data: ord } = await db
      .from("orders")
      .select("customer_name, code, lang")
      .eq("email", from)
      .order("created_at", { ascending: false })
      .limit(1);
    const o = ord?.[0] as { customer_name?: string; code?: string; lang?: string } | undefined;
    const lang = o?.lang ? normalizeLang(o.lang) : detected ?? normalizeLang(null);
    const { data: created } = await db
      .from("conversations")
      .insert({
        email: from,
        customer_name: o?.customer_name ?? name,
        code: o?.code ?? null,
        lang,
        last_message_at: new Date().toISOString(),
        unread: 0,
      })
      .select("*")
      .single();
    conv = created as typeof conv;
  }
  if (!conv) return Response.json({ ok: false, error: "conv-failed" }, { status: 500 });

  await db.from("chat_messages").insert({
    conversation_id: conv.id,
    direction: "in",
    body_original: text,
    body_it: it,
    read: false,
  });

  const newUnread = (conv.unread ?? 0) + 1;
  await db
    .from("conversations")
    .update({ unread: newUnread, last_message_at: new Date().toISOString() })
    .eq("id", conv.id);

  // alert do obsługi (Telegram + WhatsApp) — włoski + oryginał w nawiasie
  {
    try {
      const who = name || from;
      // czytelnie: najpierw tłumaczenie na włoski, niżej oryginał klienta
      const alert = [
        `💬 *Nuovo messaggio da ${who}*`,
        `━━━━━━━━━━`,
        `🇮🇹 ${it}`,
        ``,
        `📩 (originale) ${text}`,
      ].join("\n");
      await dispatch({ event: "chat_alert", email: from, name: who, telegramText: alert, whatsappText: alert });
    } catch {
      /* Make offline — wiadomość i tak zapisana */
    }
  }

  return Response.json({ ok: true, conversationId: conv.id, unread: newUnread });
}
