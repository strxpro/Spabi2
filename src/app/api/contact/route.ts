import { adminClient } from "@/lib/adminServer";
import { esc } from "@/lib/bot/telegram";
import { notifyAdmins } from "@/lib/bot/notify";
import { translateToItalian } from "@/lib/chatTranslate";
import { dispatch } from "@/lib/dispatch";
import {
  renderContactEmail,
  renderContactOwnerEmail,
  type ContactKind,
} from "@/lib/emailTemplate";

/**
 * Formularz kontaktowy + prośba o stolik (publiczny endpoint, bez sekretu).
 * POST { kind: "message"|"table", name, email?, phone, body, people?, when?, lang, website? }
 *
 * Robi wszystko po kolei:
 *  1. tłumaczy treść klienta na WŁOSKI (dla obsługi),
 *  2. zapisuje do tabeli `messages` (panel /admin → Messaggi),
 *  3. wysyła powiadomienia (lib/dispatch.ts) z GOTOWYMI mailami:
 *     - emailSubject/emailHtml → podziękowanie dla KLIENTA (jego język),
 *     - ownerSubject/ownerHtml → powiadomienie dla WŁAŚCICIELA (po włosku),
 *     - whatsappText → alert WhatsApp/Telegram.
 * `website` to honeypot antyspamowy — wypełnione pole = bot, udajemy sukces.
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  let b: {
    kind?: string;
    name?: string;
    email?: string;
    phone?: string;
    body?: string;
    people?: string;
    when?: string;
    lang?: string;
    website?: string;
  };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }

  // honeypot: bot wypełnił ukryte pole — nie zapisujemy, ale odpowiadamy ok
  if (b.website && String(b.website).trim() !== "") return Response.json({ ok: true });

  const kind: ContactKind = b.kind === "table" ? "table" : "message";
  const name = String(b.name ?? "").trim().slice(0, 80);
  const email = String(b.email ?? "").trim().toLowerCase().slice(0, 120);
  const phone = String(b.phone ?? "").trim().slice(0, 24);
  const body = String(b.body ?? "").trim().slice(0, 2000);
  const people = String(b.people ?? "").trim().slice(0, 8);
  const when = String(b.when ?? "").trim().slice(0, 40);
  const lang = String(b.lang ?? "en").slice(0, 2);

  if (!body || !phone) return Response.json({ ok: false, error: "missing-params" }, { status: 400 });
  if (email && !EMAIL_RE.test(email)) return Response.json({ ok: false, error: "bad-email" }, { status: 400 });

  // stoliki wyłączone z bota / panelu (reservations_enabled=false) — strona
  // chowa zakładkę, a tu blokujemy też stare karty otwarte przed zmianą
  if (kind === "table") {
    const sdb = adminClient();
    if (sdb) {
      const { data } = await sdb.from("site_settings").select("value").eq("key", "reservations_enabled").limit(1);
      if (data?.[0]?.value === false) return Response.json({ ok: false, error: "reservations-off" }, { status: 409 });
    }
  }

  // 1) tłumaczenie treści na włoski (fallback: oryginał — nie gubimy wiadomości)
  const { it } = await translateToItalian(body);

  // etykieta szczegółów prośby o stolik (np. "🪑 4 os. · 2026-07-20 20:00")
  const detailsLabel =
    kind === "table" ? ["🪑", people && `${people} pers.`, when].filter(Boolean).join(" · ") : null;

  // 2) zapis do panelu admina (Messaggi) — po włosku + oryginał
  const db = adminClient();
  let saved = false;
  if (db) {
    const adminBody = [
      kind === "table" ? `🪑 RICHIESTA TAVOLO${detailsLabel ? ` (${detailsLabel})` : ""}` : null,
      it,
      it.trim() !== body.trim() ? `— originale (${lang}): ${body}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");
    const { error } = await db.from("messages").insert({
      name: name || null,
      email: email || null,
      phone: phone || null,
      body: adminBody,
    });
    saved = !error;
  }

  // 3) e-mail do klienta, e-mail do właściciela i Telegram (własna poczta albo Make: patrz lib/dispatch.ts)
  const clientMail = email
    ? renderContactEmail(lang, kind, { name: name || null, body, detailsLabel })
    : null;
  const ownerMail = renderContactOwnerEmail({
    kind,
    name: name || null,
    email: email || null,
    phone,
    bodyIt: it,
    bodyOriginal: body,
    lang,
    people: people || null,
    whenLabel: when || null,
  });
  const alert = [
    kind === "table" ? `🪑 *Richiesta tavolo* da ${name || phone}` : `💌 *Messaggio dal sito* da ${name || phone}`,
    `━━━━━━━━━━`,
    detailsLabel ? `${detailsLabel}` : null,
    `📞 ${phone}`,
    email ? `✉️ ${email}` : null,
    ``,
    `🇮🇹 ${it}`,
  ]
    .filter((x) => x !== null)
    .join("\n");
  const notified = await dispatch(
    {
      event: "contact",
      kind,
      name,
      email: email || null,
      phone,
      emailSubject: clientMail?.subject ?? null,
      emailHtml: clientMail?.html ?? null,
      ownerSubject: ownerMail.subject,
      ownerHtml: ownerMail.html,
      telegramText: alert,
      whatsappText: alert,
    },
    process.env.MAKE_CONTACT_WEBHOOK
  );
  // bez poczty i bez Make obsługa i tak dostaje wiadomość prosto od bota
  if (!notified) await notifyAdmins(esc(alert).replace(/\*([^*\n]+)\*/g, "<b>$1</b>"));

  if (!saved && !notified) {
    return Response.json({ ok: false, error: "not-delivered" }, { status: 500 });
  }
  return Response.json({ ok: true, saved, notified });
}
