import { dispatch } from "@/lib/dispatch";
import { adminClient, isAuthorized } from "@/lib/adminServer";
import { translateFromItalian } from "@/lib/chatTranslate";
import { normalizeLang } from "@/lib/chatLang";
import { renderMessageEmail } from "@/lib/emailTemplate";

/**
 * Panel admina — czat.
 * GET  /api/admin/chat            → lista konwersacji + totalUnread
 * GET  /api/admin/chat?email=...  → jedna konwersacja + wiadomości
 * POST /api/admin/chat { email, text }  → wyślij (IT→język klienta) + mail
 * Autoryzacja: x-admin-secret.
 */
export const dynamic = "force-dynamic";

function auth(request: Request): boolean {
  const url = new URL(request.url);
  return isAuthorized(url.searchParams.get("secret") ?? request.headers.get("x-admin-secret"));
}

export async function GET(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const email = new URL(request.url).searchParams.get("email");

  if (email) {
    const { data: cData } = await db.from("conversations").select("*").eq("email", email).limit(1);
    const conversation = cData?.[0] ?? null;
    if (!conversation) return Response.json({ ok: false, error: "not-found" }, { status: 404 });
    const { data: messages } = await db
      .from("chat_messages")
      .select("id, direction, body_original, body_it, read, created_at")
      .eq("conversation_id", (conversation as { id: number }).id)
      .order("created_at", { ascending: true });
    return Response.json({ ok: true, conversation, messages: messages ?? [] });
  }

  const { data, error } = await db
    .from("conversations")
    .select("id, email, customer_name, lang, code, last_message_at, unread")
    .order("last_message_at", { ascending: false })
    .limit(200);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  const conversations = data ?? [];
  const totalUnread = conversations.reduce((s, c) => s + (Number((c as { unread?: number }).unread) || 0), 0);
  return Response.json({ ok: true, conversations, totalUnread });
}

export async function POST(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  let email = "";
  let text = "";
  try {
    const b = (await request.json()) as { email?: string; text?: string };
    email = String(b.email ?? "").trim().toLowerCase();
    text = String(b.text ?? "").trim();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!email || !text) return Response.json({ ok: false, error: "missing-params" }, { status: 400 });

  const { data: cData } = await db.from("conversations").select("*").eq("email", email).limit(1);
  let conv = cData?.[0] as { id: number; email: string; lang: string; code: string | null } | undefined;
  // brak rozmowy → utwórz (dociągnij dane klienta z ostatniego zamówienia).
  // Dzięki temu można pisać także wprost z karty zamówienia w panelu.
  if (!conv) {
    const { data: ord } = await db
      .from("orders")
      .select("customer_name, code, lang")
      .eq("email", email)
      .order("created_at", { ascending: false })
      .limit(1);
    const o = ord?.[0] as { customer_name?: string; code?: string; lang?: string } | undefined;
    const { data: created } = await db
      .from("conversations")
      .insert({
        email,
        customer_name: o?.customer_name ?? null,
        code: o?.code ?? null,
        lang: normalizeLang(o?.lang ?? null),
        last_message_at: new Date().toISOString(),
        unread: 0,
      })
      .select("*")
      .single();
    conv = created as typeof conv;
  }
  if (!conv) return Response.json({ ok: false, error: "conv-failed" }, { status: 500 });

  const lang = normalizeLang(conv.lang);
  const translated = await translateFromItalian(text, lang);
  if (translated === null) return Response.json({ ok: false, error: "translate-failed" }, { status: 502 });

  const { subject, html } = renderMessageEmail(lang, translated, conv.code ?? undefined);

  // wysyłka przez Make (moduł Email z Reply-To: info@spabinext.com)
  {
    try {
      await dispatch({
          event: "chat_out",
          to: conv.email,
          replyTo: "info@spabinext.com",
          emailSubject: subject,
          emailHtml: html,
          lang,
          code: conv.code ?? null,
        });
    } catch {
      /* Make offline — wiadomość i tak zapisana */
    }
  }

  const { data: msg } = await db
    .from("chat_messages")
    .insert({
      conversation_id: conv.id,
      direction: "out",
      body_original: translated,
      body_it: text,
      read: true,
    })
    .select("id, direction, body_original, body_it, read, created_at")
    .single();

  await db.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", conv.id);

  return Response.json({ ok: true, message: msg });
}
