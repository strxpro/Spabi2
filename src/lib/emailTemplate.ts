/**
 * Wspólny generator pięknych, wielojęzycznych e-maili (SpabiNext).
 * Używany serwerowo (endpoint, verify/send) i po stronie klienta (webhook).
 * Czysta funkcja — bez zależności serwerowych.
 */

import { localPrice } from "./currency";
import type { Locale } from "@/i18n/config";

export type EmailEvent = "code" | "received" | "preparing" | "ready" | "cancelled";
export type EmailLocale = "it" | "pl" | "en" | "es" | "fr" | "de";
export const EMAIL_LOCALES: EmailLocale[] = ["it", "pl", "en", "es", "fr", "de"];
export type EmailItem = { name: string; qty: number; price?: string | null };

const BRAND = {
  red: "#d5121e",
  cream: "#ffe9e5",
  creamSoft: "#ffffff",
  yellow: "#ffb84d",
  ink: "#21090b",
  name: "SpabiNext",
  address: "Piazza Villamarina 28, 07028 Santa Teresa Gallura",
  phone: "+39 0789 755566",
  email: "info@spabinext.com",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Piazza+Villamarina+28+07028+Santa+Teresa+Gallura",
};

/** Cena bez podwójnego „€" — pozycje bywają już zapisane jako „€ 9,00". */
function fmtPrice(p: string): string {
  return /€|zł|\$|£/.test(p) ? p.trim() : `€ ${p.trim()}`;
}

/** Orientacyjny przelicznik na walutę języka klienta, np. „≈ 39 zł" (albo ""). */
function convHint(price: string, loc: EmailLocale): string {
  const lp = localPrice(price, loc as Locale);
  return lp
    ? `<span style="color:rgba(43,19,15,0.45);font-size:12px;white-space:nowrap"> ${esc(lp)}</span>`
    : "";
}

/** Napisy kontakt / dojazd / „damy znać" — per język. */
const CONTACT: Record<EmailLocale, { reply: string; directions: string; readyNote: string }> = {
  it: { reply: "Puoi rispondere a questa email e ti risponderemo, oppure chiamaci al", directions: "Come arrivare", readyNote: "Ti avvisiamo appena sarà pronto per il ritiro." },
  pl: { reply: "Możesz odpowiedzieć na tego maila, a my się odezwiemy, albo zadzwoń pod", directions: "Dojazd", readyNote: "Damy Ci znać, gdy będzie gotowe do odbioru." },
  en: { reply: "You can reply to this email and we'll get back to you, or call us at", directions: "Get directions", readyNote: "We'll let you know as soon as it's ready for pickup." },
  es: { reply: "Puedes responder a este correo y te contestaremos, o llámanos al", directions: "Cómo llegar", readyNote: "Te avisaremos en cuanto esté listo para recoger." },
  fr: { reply: "Vous pouvez répondre à cet e-mail et nous vous répondrons, ou appelez-nous au", directions: "Itinéraire", readyNote: "Nous vous préviendrons dès qu'elle sera prête à emporter." },
  de: { reply: "Du kannst auf diese E-Mail antworten und wir melden uns, oder ruf uns an unter", directions: "Route", readyNote: "Wir sagen dir Bescheid, sobald sie zur Abholung bereit ist." },
};

type Copy = { subject: string; title: string; intro: string; orderLabel: string; etaLabel: string; footer: string };

const T: Record<EmailLocale, Record<EmailEvent, Copy>> = {
  it: {
    code: { subject: "Il tuo codice di verifica", title: "Conferma il tuo ordine", intro: "Il tuo codice a 5 cifre è: <b>{code}</b>", orderLabel: "Il tuo ordine", etaLabel: "Tempo stimato", footer: "A presto da SpabiNext!" },
    received: { subject: "Abbiamo ricevuto il tuo ordine ⏳", title: "Ordine ricevuto ⏳", intro: "Abbiamo ricevuto il tuo ordine <b>#{code}</b>! Ti confermiamo appena la cucina lo accetta — il tempo di preparazione parte da quel momento. Ti avvisiamo noi. 🍕", orderLabel: "Il tuo ordine", etaLabel: "Tempo stimato", footer: "A presto da SpabiNext!" },
    preparing: { subject: "La tua pizza è nel forno 🔥", title: "In preparazione", intro: "Il tuo ordine <b>#{code}</b> è in preparazione nel nostro forno a legna. Tempo stimato: <b>{eta} min</b>.", orderLabel: "Il tuo ordine", etaLabel: "Tempo stimato", footer: "A presto da SpabiNext!" },
    ready: { subject: "La tua pizza è pronta! 🍕", title: "Pronta per il ritiro", intro: "Il tuo ordine <b>#{code}</b> ti aspetta caldo da SpabiNext. Buon appetito!", orderLabel: "Il tuo ordine", etaLabel: "Tempo stimato", footer: "Ti aspettiamo!" },
    cancelled: { subject: "Ordine annullato", title: "Ordine annullato", intro: "Purtroppo il tuo ordine <b>#{code}</b> è stato annullato. Ci scusiamo per il disagio.", orderLabel: "Ordine", etaLabel: "Tempo stimato", footer: "A presto da SpabiNext." },
  },
  pl: {
    code: { subject: "Twój kod weryfikacyjny", title: "Potwierdź zamówienie", intro: "Twój 5-cyfrowy kod to: <b>{code}</b>", orderLabel: "Twoje zamówienie", etaLabel: "Szacowany czas", footer: "Do zobaczenia w SpabiNext!" },
    received: { subject: "Dostaliśmy Twoje zamówienie ⏳", title: "Zamówienie otrzymane ⏳", intro: "Dostaliśmy Twoje zamówienie <b>#{code}</b>! Potwierdzimy, gdy tylko kuchnia je przyjmie — czas przygotowania liczy się od tego momentu. Damy Ci znać. 🍕", orderLabel: "Twoje zamówienie", etaLabel: "Szacowany czas", footer: "Do zobaczenia w SpabiNext!" },
    preparing: { subject: "Twoja pizza trafiła do pieca 🔥", title: "W przygotowaniu", intro: "Twoje zamówienie <b>#{code}</b> jest przygotowywane w piecu opalanym drewnem. Szacowany czas: <b>{eta} min</b>.", orderLabel: "Twoje zamówienie", etaLabel: "Szacowany czas", footer: "Do zobaczenia w SpabiNext!" },
    ready: { subject: "Twoja pizza jest gotowa! 🍕", title: "Gotowe do odbioru", intro: "Twoje zamówienie <b>#{code}</b> czeka na Ciebie ciepłe w SpabiNext. Smacznego!", orderLabel: "Twoje zamówienie", etaLabel: "Szacowany czas", footer: "Czekamy na Ciebie!" },
    cancelled: { subject: "Zamówienie anulowane", title: "Zamówienie anulowane", intro: "Niestety Twoje zamówienie <b>#{code}</b> zostało anulowane. Przepraszamy.", orderLabel: "Zamówienie", etaLabel: "Szacowany czas", footer: "Do zobaczenia w SpabiNext." },
  },
  en: {
    code: { subject: "Your verification code", title: "Confirm your order", intro: "Your 5-digit code is: <b>{code}</b>", orderLabel: "Your order", etaLabel: "Estimated time", footer: "See you at SpabiNext!" },
    received: { subject: "We got your order ⏳", title: "Order received ⏳", intro: "We got your order <b>#{code}</b>! We'll confirm as soon as the kitchen accepts it — the prep time starts from that moment. We'll let you know. 🍕", orderLabel: "Your order", etaLabel: "Estimated time", footer: "See you at SpabiNext!" },
    preparing: { subject: "Your pizza is in the oven 🔥", title: "Being prepared", intro: "Your order <b>#{code}</b> is being prepared in our wood-fired oven. Estimated time: <b>{eta} min</b>.", orderLabel: "Your order", etaLabel: "Estimated time", footer: "See you at SpabiNext!" },
    ready: { subject: "Your pizza is ready! 🍕", title: "Ready for pickup", intro: "Your order <b>#{code}</b> is waiting hot at SpabiNext. Enjoy!", orderLabel: "Your order", etaLabel: "Estimated time", footer: "See you soon!" },
    cancelled: { subject: "Order cancelled", title: "Order cancelled", intro: "Unfortunately your order <b>#{code}</b> has been cancelled. We apologize.", orderLabel: "Order", etaLabel: "Estimated time", footer: "See you at SpabiNext." },
  },
  es: {
    code: { subject: "Tu código de verificación", title: "Confirma tu pedido", intro: "Tu código de 5 dígitos es: <b>{code}</b>", orderLabel: "Tu pedido", etaLabel: "Tiempo estimado", footer: "¡Nos vemos en SpabiNext!" },
    received: { subject: "Hemos recibido tu pedido ⏳", title: "Pedido recibido ⏳", intro: "¡Hemos recibido tu pedido <b>#{code}</b>! Te confirmaremos en cuanto la cocina lo acepte — el tiempo de preparación empieza en ese momento. Te avisamos. 🍕", orderLabel: "Tu pedido", etaLabel: "Tiempo estimado", footer: "¡Nos vemos en SpabiNext!" },
    preparing: { subject: "Tu pizza está en el horno 🔥", title: "En preparación", intro: "Tu pedido <b>#{code}</b> se está preparando en nuestro horno de leña. Tiempo estimado: <b>{eta} min</b>.", orderLabel: "Tu pedido", etaLabel: "Tiempo estimado", footer: "¡Nos vemos en SpabiNext!" },
    ready: { subject: "¡Tu pizza está lista! 🍕", title: "Lista para recoger", intro: "Tu pedido <b>#{code}</b> te espera caliente en SpabiNext. ¡Buen provecho!", orderLabel: "Tu pedido", etaLabel: "Tiempo estimado", footer: "¡Te esperamos!" },
    cancelled: { subject: "Pedido cancelado", title: "Pedido cancelado", intro: "Lamentablemente tu pedido <b>#{code}</b> ha sido cancelado. Disculpa las molestias.", orderLabel: "Pedido", etaLabel: "Tiempo estimado", footer: "Nos vemos en SpabiNext." },
  },
  fr: {
    code: { subject: "Votre code de vérification", title: "Confirmez votre commande", intro: "Votre code à 5 chiffres est : <b>{code}</b>", orderLabel: "Votre commande", etaLabel: "Temps estimé", footer: "À bientôt chez SpabiNext !" },
    received: { subject: "Nous avons reçu votre commande ⏳", title: "Commande reçue ⏳", intro: "Nous avons bien reçu votre commande <b>#{code}</b> ! Nous vous confirmons dès que la cuisine l'accepte — le temps de préparation démarre à ce moment. Nous vous préviendrons. 🍕", orderLabel: "Votre commande", etaLabel: "Temps estimé", footer: "À bientôt chez SpabiNext !" },
    preparing: { subject: "Votre pizza est au four 🔥", title: "En préparation", intro: "Votre commande <b>#{code}</b> est en préparation dans notre four à bois. Temps estimé : <b>{eta} min</b>.", orderLabel: "Votre commande", etaLabel: "Temps estimé", footer: "À bientôt chez SpabiNext !" },
    ready: { subject: "Votre pizza est prête ! 🍕", title: "Prête à emporter", intro: "Votre commande <b>#{code}</b> vous attend au chaud chez SpabiNext. Bon appétit !", orderLabel: "Votre commande", etaLabel: "Temps estimé", footer: "À très vite !" },
    cancelled: { subject: "Commande annulée", title: "Commande annulée", intro: "Malheureusement votre commande <b>#{code}</b> a été annulée. Nous nous excusons.", orderLabel: "Commande", etaLabel: "Temps estimé", footer: "À bientôt chez SpabiNext." },
  },
  de: {
    code: { subject: "Dein Bestätigungscode", title: "Bestätige deine Bestellung", intro: "Dein 5-stelliger Code lautet: <b>{code}</b>", orderLabel: "Deine Bestellung", etaLabel: "Geschätzte Zeit", footer: "Bis bald bei SpabiNext!" },
    received: { subject: "Wir haben deine Bestellung erhalten ⏳", title: "Bestellung erhalten ⏳", intro: "Wir haben deine Bestellung <b>#{code}</b> erhalten! Wir bestätigen, sobald die Küche sie annimmt — die Zubereitungszeit beginnt ab diesem Moment. Wir melden uns. 🍕", orderLabel: "Deine Bestellung", etaLabel: "Geschätzte Zeit", footer: "Bis bald bei SpabiNext!" },
    preparing: { subject: "Deine Pizza ist im Ofen 🔥", title: "Wird zubereitet", intro: "Deine Bestellung <b>#{code}</b> wird in unserem Holzofen zubereitet. Geschätzte Zeit: <b>{eta} min</b>.", orderLabel: "Deine Bestellung", etaLabel: "Geschätzte Zeit", footer: "Bis bald bei SpabiNext!" },
    ready: { subject: "Deine Pizza ist fertig! 🍕", title: "Bereit zur Abholung", intro: "Deine Bestellung <b>#{code}</b> wartet warm bei SpabiNext. Guten Appetit!", orderLabel: "Deine Bestellung", etaLabel: "Geschätzte Zeit", footer: "Wir freuen uns auf dich!" },
    cancelled: { subject: "Bestellung storniert", title: "Bestellung storniert", intro: "Leider wurde deine Bestellung <b>#{code}</b> storniert. Wir entschuldigen uns.", orderLabel: "Bestellung", etaLabel: "Geschätzte Zeit", footer: "Bis bald bei SpabiNext." },
  },
};

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch] as string));
}

const MSG: Record<EmailLocale, { subject: string; title: string; intro: string; footer: string }> = {
  it: { subject: "Un messaggio da SpabiNext 🍕", title: "Messaggio da SpabiNext", intro: "Hai ricevuto una risposta dal nostro team riguardo il tuo ordine:", footer: "A presto da SpabiNext!" },
  pl: { subject: "Wiadomość od SpabiNext 🍕", title: "Wiadomość od SpabiNext", intro: "Otrzymałeś odpowiedź od naszego zespołu w sprawie zamówienia:", footer: "Do zobaczenia w SpabiNext!" },
  en: { subject: "A message from SpabiNext 🍕", title: "Message from SpabiNext", intro: "You've received a reply from our team about your order:", footer: "See you at SpabiNext!" },
  es: { subject: "Un mensaje de SpabiNext 🍕", title: "Mensaje de SpabiNext", intro: "Has recibido una respuesta de nuestro equipo sobre tu pedido:", footer: "¡Nos vemos en SpabiNext!" },
  fr: { subject: "Un message de SpabiNext 🍕", title: "Message de SpabiNext", intro: "Vous avez reçu une réponse de notre équipe concernant votre commande :", footer: "À bientôt chez SpabiNext !" },
  de: { subject: "Eine Nachricht von SpabiNext 🍕", title: "Nachricht von SpabiNext", intro: "Du hast eine Antwort von unserem Team zu deiner Bestellung erhalten:", footer: "Bis bald bei SpabiNext!" },
};

/**
 * E-mail z WIADOMOŚCIĄ od restauracji do klienta (w jego języku).
 * `text` = już przetłumaczona treść. Ładny szablon „odpowiedź od nas".
 */
export function renderMessageEmail(locale: string, text: string, code?: string): { subject: string; html: string } {
  const loc = (EMAIL_LOCALES as string[]).includes(locale) ? (locale as EmailLocale) : "en";
  const m = MSG[loc];
  const mc = CONTACT[loc];
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.12)">
      <tr><td style="background:${BRAND.red};padding:22px 28px" align="center"><div style="font-size:24px;font-weight:900;letter-spacing:4px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">💬 ${BRAND.name}</div></td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 6px;font-size:23px;color:${BRAND.red};text-align:center">${esc(m.title)}</h1>
        ${code ? `<p style="margin:0 0 12px;text-align:center;font-size:13px;color:rgba(43,19,15,0.5)">#${esc(code)}</p>` : ""}
        <p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:${BRAND.ink};text-align:center">${esc(m.intro)}</p>
        <div style="margin:0 auto;max-width:460px;background:#fff;border-left:4px solid ${BRAND.red};border-radius:10px;padding:16px 18px;font-size:16px;line-height:1.5;color:${BRAND.ink}">${esc(text)}</div>
        <div style="margin-top:20px;text-align:center">
          <a href="${BRAND.mapsUrl}" style="display:inline-block;background:${BRAND.creamSoft};color:${BRAND.ink};text-decoration:none;border:2px solid ${BRAND.ink};border-radius:999px;padding:10px 20px;font-weight:bold;font-size:14px">📍 ${esc(mc.directions)}</a>
        </div>
        <div style="margin-top:18px;padding-top:16px;border-top:1px solid rgba(43,19,15,0.12);text-align:center;font-size:13px;line-height:1.6;color:rgba(43,19,15,0.7)">
          ${esc(mc.reply)} <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:${BRAND.red};font-weight:bold;text-decoration:none">${esc(BRAND.phone)}</a><br>
          <a href="mailto:${BRAND.email}" style="color:${BRAND.red};text-decoration:none">${esc(BRAND.email)}</a>
        </div>
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:20px 28px" align="center">
        <div style="color:${BRAND.cream};font-size:14px;margin-bottom:6px">${esc(m.footer)}</div>
        <div style="color:rgba(236,226,206,0.7);font-size:12px">${esc(BRAND.address)} · <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.phone)}</a> · <a href="mailto:${BRAND.email}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.email)}</a></div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: m.subject, html };
}

/**
 * E-mail do WŁAŚCICIELA/kuchni (zawsze PO WŁOSKU) — powiadomienie o nowym
 * zamówieniu, ładny szablon z emotkami. Pola puste (note) są pomijane.
 */
export function renderOwnerEmail(opts: {
  code: string;
  items?: EmailItem[];
  pickupLabel?: string;
  name?: string | null;
  phone?: string | null;
  note?: string | null;
  eta?: number | null;
}): { subject: string; html: string } {
  const items = opts.items ?? [];
  const itemsRows = items.length
    ? `<table role="presentation" width="100%" style="border-collapse:collapse;margin-top:8px">${items
        .map(
          (it) =>
            `<tr><td style="padding:6px 0;border-bottom:1px solid rgba(43,19,15,0.1);color:${BRAND.ink}"><b>${it.qty}×</b> ${esc(
              it.name
            )}</td>${it.price ? `<td align="right" style="padding:6px 0;border-bottom:1px solid rgba(43,19,15,0.1);color:${BRAND.red};white-space:nowrap">${esc(fmtPrice(it.price))}</td>` : "<td></td>"}</tr>`
        )
        .join("")}</table>`
    : "";

  const row = (icon: string, label: string, val: string) =>
    `<tr><td style="padding:5px 0;color:${BRAND.ink};font-size:15px">${icon} <b>${esc(label)}</b> ${val}</td></tr>`;

  const infoRows =
    (opts.pickupLabel ? row("🕒", "Ritiro:", esc(opts.pickupLabel)) : "") +
    (opts.name ? row("👤", "Cliente:", esc(opts.name)) : "") +
    (opts.phone ? row("📞", "Tel:", esc(opts.phone)) : "") +
    (opts.eta ? row("⏱️", "Tempo:", `~${opts.eta} min`) : "") +
    (opts.note ? row("💬", "Note:", esc(opts.note)) : "");

  const html = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.12)">
      <tr><td style="background:${BRAND.red};padding:20px 28px" align="center"><div style="font-size:22px;font-weight:900;letter-spacing:3px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">🍕 ${BRAND.name} — Nuovo ordine</div></td></tr>
      <tr><td style="padding:26px">
        <h1 style="margin:0 0 12px;font-size:26px;color:${BRAND.red};text-align:center">Ordine #${esc(opts.code)}</h1>
        <table role="presentation" width="100%">${infoRows}</table>
        ${itemsRows ? `<div style="margin-top:16px"><div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:rgba(43,19,15,0.6)">🧾 Ordine</div>${itemsRows}</div>` : ""}
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:16px 28px" align="center"><div style="color:rgba(236,226,206,0.8);font-size:12px">${esc(BRAND.address)} · ${esc(BRAND.phone)}</div></td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  return { subject: `🍕 Nuovo ordine #${opts.code}`, html };
}

const MANAGE: Record<EmailLocale, { text: string; button: string }> = {
  it: { text: "Vuoi cambiare qualcosa o annullare il tuo ordine?", button: "Gestisci l'ordine" },
  pl: { text: "Chcesz coś zmienić lub anulować zamówienie?", button: "Zarządzaj zamówieniem" },
  en: { text: "Want to change something or cancel your order?", button: "Manage order" },
  es: { text: "¿Quieres cambiar algo o cancelar tu pedido?", button: "Gestionar pedido" },
  fr: { text: "Vous voulez modifier ou annuler votre commande ?", button: "Gérer la commande" },
  de: { text: "Möchtest du etwas ändern oder die Bestellung stornieren?", button: "Bestellung verwalten" },
};

export function renderEmail(
  event: EmailEvent,
  locale: string,
  opts: { code: string; items?: EmailItem[]; eta?: number | null; manageUrl?: string }
): { subject: string; html: string } {
  const loc = (EMAIL_LOCALES as string[]).includes(locale) ? (locale as EmailLocale) : "en";
  const c = T[loc][event];
  const code = opts.code || "—";
  const items = opts.items ?? [];
  const eta = opts.eta ?? null;
  const showItems = (event === "received" || event === "preparing" || event === "ready") && items.length > 0;
  const showEta = (event === "preparing" || event === "received") && !!eta;

  const intro = c.intro.replace("{code}", esc(code)).replace("{eta}", String(eta ?? "~"));

  const itemsRows = showItems
    ? `<div style="margin-top:18px"><div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:rgba(43,19,15,0.6);margin-bottom:2px">${esc(
        c.orderLabel
      )}</div><table role="presentation" width="100%" style="border-collapse:collapse;margin-top:8px">${items
        .map(
          (it) =>
            `<tr><td style="padding:6px 0;border-bottom:1px solid rgba(43,19,15,0.1);color:${BRAND.ink}"><b>${it.qty}×</b> ${esc(
              it.name
            )}</td>${it.price ? `<td align="right" style="padding:6px 0;border-bottom:1px solid rgba(43,19,15,0.1);color:${BRAND.red};white-space:nowrap">${esc(fmtPrice(it.price))}${convHint(it.price, loc)}</td>` : "<td></td>"}</tr>`
        )
        .join("")}</table></div>`
    : "";

  const etaBadge = showEta
    ? `<span style="display:inline-block;background:${BRAND.yellow};color:${BRAND.ink};border-radius:999px;padding:6px 14px;font-weight:bold;font-size:13px">${esc(c.etaLabel)}: ~${eta} min</span>`
    : "";

  // przycisk „zarządzaj/edytuj zamówienie" — TYLKO gdy da się jeszcze edytować
  // (zaraz po złożeniu). W trakcie przygotowania/gotowe/anulowane już nie.
  const m = MANAGE[loc];
  const manageBlock =
    opts.manageUrl && event === "received"
      ? `<div style="margin-top:22px;text-align:center">
          <div style="font-size:13px;color:rgba(43,19,15,0.6);margin-bottom:8px">${esc(m.text)}</div>
          <a href="${esc(opts.manageUrl)}" style="display:inline-block;background:${BRAND.red};color:${BRAND.cream};text-decoration:none;border-radius:999px;padding:11px 22px;font-weight:bold;font-size:14px">✏️ ${esc(m.button)}</a>
        </div>`
      : "";

  // „damy znać gdy gotowe" — w mailu o przygotowaniu
  const ct = CONTACT[loc];
  const readyNoteBlock =
    event === "preparing"
      ? `<p style="margin:8px 0 0;font-size:14px;line-height:1.5;color:rgba(43,19,15,0.7);text-align:center">🔔 ${esc(ct.readyNote)}</p>`
      : "";

  // dojazd (Google Maps) + kontakt (odpowiedz na mail / zadzwoń) — we wszystkich
  const directionsBtn = `<div style="margin-top:20px;text-align:center">
      <a href="${BRAND.mapsUrl}" style="display:inline-block;background:${BRAND.creamSoft};color:${BRAND.ink};text-decoration:none;border:2px solid ${BRAND.ink};border-radius:999px;padding:10px 20px;font-weight:bold;font-size:14px">📍 ${esc(ct.directions)}</a>
      <div style="margin-top:8px;font-size:12px;color:rgba(43,19,15,0.55)">${esc(BRAND.address)}</div>
    </div>`;
  const contactBlock = `<div style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(43,19,15,0.12);text-align:center;font-size:13px;line-height:1.6;color:rgba(43,19,15,0.7)">
      ${esc(ct.reply)} <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:${BRAND.red};font-weight:bold;text-decoration:none">${esc(BRAND.phone)}</a><br>
      <a href="mailto:${BRAND.email}" style="color:${BRAND.red};text-decoration:none">${esc(BRAND.email)}</a>
    </div>`;

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  @keyframes spabiPop{0%{transform:scale(0.8)}60%{transform:scale(1.12)}100%{transform:scale(1)}}
  @keyframes spabiFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
  .spabi-emoji{display:inline-block;animation:spabiFloat 2.4s ease-in-out infinite}
  .spabi-card{animation:spabiPop .5s ease-out both}
  .spabi-btn{transition:transform .15s ease,box-shadow .15s ease}
  .spabi-btn:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(0,0,0,0.18)}
</style></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" class="spabi-card" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:22px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.14)">
      <tr><td style="background:${BRAND.red};padding:22px 28px" align="center"><div style="font-size:26px;font-weight:900;letter-spacing:4px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">${BRAND.name}</div></td></tr>
      <tr><td style="padding:28px">
        <div style="font-size:48px;line-height:1;text-align:center"><span class="spabi-emoji">🍕</span></div>
        <h1 style="margin:14px 0 8px;font-size:24px;color:${BRAND.red};text-align:center">${esc(c.title)}</h1>
        <p style="margin:0 0 6px;font-size:16px;line-height:1.55;color:${BRAND.ink};text-align:center">${intro}</p>
        ${readyNoteBlock}
        <div style="text-align:center;margin:12px 0 4px">${etaBadge}</div>
        ${itemsRows}
        ${manageBlock}
        ${directionsBtn}
        ${contactBlock}
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:20px 28px" align="center">
        <div style="color:${BRAND.cream};font-size:14px;margin-bottom:6px">${esc(c.footer)}</div>
        <div style="color:rgba(236,226,206,0.7);font-size:12px">${esc(BRAND.address)} · <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.phone)}</a> · <a href="mailto:${BRAND.email}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.email)}</a></div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  return { subject: c.subject, html };
}

// ============================================================
// E-mail „Twoje zamówienia" (przypomnienie numerów) — lista z datami/statusem
// ============================================================

type RemindOrder = {
  code: string;
  status: string;
  created_at: string;
  items?: EmailItem[] | null;
  edited?: boolean | null;
};

const REMIND: Record<EmailLocale, { subject: string; title: string; intro: string; none: string; dateLabel: string }> = {
  it: { subject: "I tuoi ordini da SpabiNext 🧾", title: "I tuoi ordini", intro: "Ecco i tuoi ordini recenti con i numeri:", none: "Non abbiamo trovato ordini per questa email.", dateLabel: "Data" },
  pl: { subject: "Twoje zamówienia w SpabiNext 🧾", title: "Twoje zamówienia", intro: "Oto Twoje ostatnie zamówienia wraz z numerami:", none: "Nie znaleźliśmy zamówień dla tego adresu e-mail.", dateLabel: "Data" },
  en: { subject: "Your SpabiNext orders 🧾", title: "Your orders", intro: "Here are your recent orders with their numbers:", none: "We couldn't find any orders for this email.", dateLabel: "Date" },
  es: { subject: "Tus pedidos en SpabiNext 🧾", title: "Tus pedidos", intro: "Aquí tienes tus pedidos recientes con sus números:", none: "No encontramos pedidos para este correo.", dateLabel: "Fecha" },
  fr: { subject: "Vos commandes SpabiNext 🧾", title: "Vos commandes", intro: "Voici vos commandes récentes avec leurs numéros :", none: "Aucune commande trouvée pour cet e-mail.", dateLabel: "Date" },
  de: { subject: "Deine SpabiNext-Bestellungen 🧾", title: "Deine Bestellungen", intro: "Hier sind deine letzten Bestellungen mit Nummern:", none: "Keine Bestellungen für diese E-Mail gefunden.", dateLabel: "Datum" },
};

const STATUS_LABEL: Record<EmailLocale, Record<string, string>> = {
  it: { pending: "In attesa", preparing: "In preparazione", ready: "Pronto", done: "Ritirato", cancelled: "Annullato" },
  pl: { pending: "Oczekuje", preparing: "W przygotowaniu", ready: "Gotowe", done: "Odebrane", cancelled: "Anulowane" },
  en: { pending: "Pending", preparing: "Preparing", ready: "Ready", done: "Picked up", cancelled: "Cancelled" },
  es: { pending: "Pendiente", preparing: "En preparación", ready: "Listo", done: "Recogido", cancelled: "Cancelado" },
  fr: { pending: "En attente", preparing: "En préparation", ready: "Prêt", done: "Retiré", cancelled: "Annulé" },
  de: { pending: "Ausstehend", preparing: "In Zubereitung", ready: "Fertig", done: "Abgeholt", cancelled: "Storniert" },
};

const EDITED_LABEL: Record<EmailLocale, string> = { it: "modificato", pl: "edytowane", en: "edited", es: "editado", fr: "modifié", de: "bearbeitet" };

export function renderOrdersListEmail(locale: string, orders: RemindOrder[]): { subject: string; html: string } {
  const loc = (EMAIL_LOCALES as string[]).includes(locale) ? (locale as EmailLocale) : "en";
  const r = REMIND[loc];
  const sl = STATUS_LABEL[loc];
  const rows = orders.length
    ? orders
        .map((o) => {
          const d = new Date(o.created_at);
          const date = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
          const items = (o.items ?? []).map((it) => `${it.qty}× ${esc(it.name)}`).join(", ");
          const st = sl[o.status] ?? o.status;
          const editedTag = o.edited ? ` · <i>${esc(EDITED_LABEL[loc])}</i>` : "";
          return `<tr>
            <td style="padding:10px 12px;border-bottom:1px solid rgba(43,19,15,0.1);vertical-align:top">
              <div style="font-weight:900;color:${BRAND.red};font-size:16px">#${esc(o.code)}</div>
              <div style="font-size:12px;color:rgba(43,19,15,0.5)">${r.dateLabel}: ${date}</div>
            </td>
            <td style="padding:10px 12px;border-bottom:1px solid rgba(43,19,15,0.1);color:${BRAND.ink};font-size:14px">${items || "—"}</td>
            <td style="padding:10px 12px;border-bottom:1px solid rgba(43,19,15,0.1);white-space:nowrap;font-size:13px;color:${BRAND.ink}">${esc(st)}${editedTag}</td>
          </tr>`;
        })
        .join("")
    : `<tr><td colspan="3" style="padding:20px;text-align:center;color:rgba(43,19,15,0.6)">${esc(r.none)}</td></tr>`;

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:22px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.14)">
      <tr><td style="background:${BRAND.red};padding:22px 28px" align="center"><div style="font-size:26px;font-weight:900;letter-spacing:4px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">${BRAND.name}</div></td></tr>
      <tr><td style="padding:26px">
        <h1 style="margin:0 0 8px;font-size:24px;color:${BRAND.red};text-align:center">🧾 ${esc(r.title)}</h1>
        <p style="margin:0 0 16px;font-size:15px;color:${BRAND.ink};text-align:center">${esc(r.intro)}</p>
        <table role="presentation" width="100%" style="border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden">${rows}</table>
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:20px 28px" align="center">
        <div style="color:rgba(236,226,206,0.8);font-size:12px">${esc(BRAND.address)} · <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.phone)}</a> · <a href="mailto:${BRAND.email}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.email)}</a></div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: r.subject, html };
}

// ============================================================
// E-mail „Zostaw opinię" (30 min po odbiorze) — klikane gwiazdki + guzik wiadomość
// ============================================================

const REVIEW: Record<EmailLocale, { subject: string; title: string; intro: string; msgBtn: string; footer: string }> = {
  it: { subject: "Com'è andata? Lascia una recensione ⭐", title: "Com'è andata?", intro: "Speriamo ti sia piaciuto! Tocca le stelle per lasciare una recensione — bastano pochi secondi.", msgBtn: "✍️ Scrivici un messaggio", footer: "Grazie e a presto da SpabiNext!" },
  pl: { subject: "Jak było? Zostaw opinię ⭐", title: "Jak było?", intro: "Mamy nadzieję, że smakowało! Kliknij gwiazdki, aby zostawić opinię — to tylko chwila.", msgBtn: "✍️ Napisz do nas", footer: "Dziękujemy i do zobaczenia w SpabiNext!" },
  en: { subject: "How was it? Leave a review ⭐", title: "How was it?", intro: "We hope you enjoyed it! Tap the stars to leave a review — it only takes a few seconds.", msgBtn: "✍️ Send us a message", footer: "Thanks and see you at SpabiNext!" },
  es: { subject: "¿Qué tal? Deja una reseña ⭐", title: "¿Qué tal estuvo?", intro: "¡Esperamos que te haya gustado! Toca las estrellas para dejar una reseña — solo unos segundos.", msgBtn: "✍️ Escríbenos", footer: "¡Gracias y hasta pronto en SpabiNext!" },
  fr: { subject: "C'était comment ? Laissez un avis ⭐", title: "C'était comment ?", intro: "Nous espérons que vous avez aimé ! Touchez les étoiles pour laisser un avis — quelques secondes suffisent.", msgBtn: "✍️ Écrivez-nous", footer: "Merci et à bientôt chez SpabiNext !" },
  de: { subject: "Wie war's? Bewerte uns ⭐", title: "Wie war's?", intro: "Wir hoffen, es hat geschmeckt! Tippe auf die Sterne, um zu bewerten — dauert nur Sekunden.", msgBtn: "✍️ Schreib uns", footer: "Danke und bis bald bei SpabiNext!" },
};

const SITE = "https://spabinext.com";

export function renderReviewEmail(locale: string, code: string): { subject: string; html: string } {
  const loc = (EMAIL_LOCALES as string[]).includes(locale) ? (locale as EmailLocale) : "en";
  const r = REVIEW[loc];
  const stars = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<a href="${SITE}/api/reviews/quick?code=${encodeURIComponent(code)}&stars=${n}&lang=${loc}" style="text-decoration:none;font-size:40px;line-height:1;color:${BRAND.yellow};margin:0 3px">★</a>`
    )
    .join("");
  // „Napisz do nas" → strona otwiera sekcję opinii z gotowym formularzem
  // i automatycznie polubi pizze z tego zamówienia (patrz Reviews.tsx)
  const msgUrl = `${SITE}/#contatti`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@keyframes spabiPop{0%{transform:scale(.8)}60%{transform:scale(1.12)}100%{transform:scale(1)}}.spabi-card{animation:spabiPop .5s ease-out both}</style></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" class="spabi-card" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:22px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.14)">
      <tr><td style="background:${BRAND.red};padding:22px 28px" align="center"><div style="font-size:26px;font-weight:900;letter-spacing:4px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">${BRAND.name}</div></td></tr>
      <tr><td style="padding:30px 28px" align="center">
        <div style="font-size:44px">🍕</div>
        <h1 style="margin:12px 0 8px;font-size:26px;color:${BRAND.red}">${esc(r.title)}</h1>
        <p style="margin:0 0 18px;font-size:16px;line-height:1.55;color:${BRAND.ink}">${esc(r.intro)}</p>
        <div style="margin:6px 0 22px">${stars}</div>
        <a href="${esc(msgUrl)}" style="display:inline-block;background:${BRAND.ink};color:${BRAND.cream};text-decoration:none;border-radius:999px;padding:12px 24px;font-weight:bold;font-size:15px">${esc(r.msgBtn)}</a>
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:20px 28px" align="center">
        <div style="color:${BRAND.cream};font-size:14px;margin-bottom:6px">${esc(r.footer)}</div>
        <div style="color:rgba(236,226,206,0.7);font-size:12px">${esc(BRAND.address)} · <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.phone)}</a></div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: r.subject, html };
}

// ============================================================
// FORMULARZ KONTAKTOWY / PROŚBA O STOLIK — potwierdzenie dla klienta
// (w jego języku) + powiadomienie dla właściciela (po włosku)
// ============================================================

export type ContactKind = "message" | "table";

const CONTACT_FORM: Record<
  EmailLocale,
  Record<ContactKind, { subject: string; title: string; intro: string; echo: string; footer: string }>
> = {
  it: {
    message: { subject: "Abbiamo ricevuto il tuo messaggio 💌", title: "Messaggio ricevuto", intro: "Grazie{name}! Il tuo messaggio è arrivato — ti risponderemo il prima possibile (di solito in giornata).", echo: "Il tuo messaggio", footer: "A presto da SpabiNext!" },
    table: { subject: "Richiesta tavolo ricevuta 🪑", title: "Richiesta tavolo ricevuta", intro: "Grazie{name}! Abbiamo ricevuto la tua richiesta di tavolo. Ti confermiamo al più presto per telefono o e-mail.", echo: "La tua richiesta", footer: "Ti aspettiamo a Santa Teresa Gallura!" },
  },
  pl: {
    message: { subject: "Dostaliśmy Twoją wiadomość 💌", title: "Wiadomość odebrana", intro: "Dzięki{name}! Twoja wiadomość do nas dotarła — odpowiemy najszybciej jak się da (zwykle tego samego dnia).", echo: "Twoja wiadomość", footer: "Do zobaczenia w SpabiNext!" },
    table: { subject: "Prośba o stolik przyjęta 🪑", title: "Prośba o stolik przyjęta", intro: "Dzięki{name}! Dostaliśmy Twoją prośbę o rezerwację stolika. Potwierdzimy ją jak najszybciej telefonicznie lub mailowo.", echo: "Twoja prośba", footer: "Czekamy na Ciebie w Santa Teresa Gallura!" },
  },
  en: {
    message: { subject: "We got your message 💌", title: "Message received", intro: "Thanks{name}! Your message has reached us — we'll reply as soon as we can (usually the same day).", echo: "Your message", footer: "See you at SpabiNext!" },
    table: { subject: "Table request received 🪑", title: "Table request received", intro: "Thanks{name}! We received your table request. We'll confirm it as soon as possible by phone or e-mail.", echo: "Your request", footer: "See you in Santa Teresa Gallura!" },
  },
  es: {
    message: { subject: "Hemos recibido tu mensaje 💌", title: "Mensaje recibido", intro: "¡Gracias{name}! Tu mensaje nos ha llegado — te responderemos lo antes posible (normalmente el mismo día).", echo: "Tu mensaje", footer: "¡Nos vemos en SpabiNext!" },
    table: { subject: "Solicitud de mesa recibida 🪑", title: "Solicitud de mesa recibida", intro: "¡Gracias{name}! Hemos recibido tu solicitud de mesa. Te la confirmaremos lo antes posible por teléfono o e-mail.", echo: "Tu solicitud", footer: "¡Te esperamos en Santa Teresa Gallura!" },
  },
  fr: {
    message: { subject: "Nous avons reçu votre message 💌", title: "Message reçu", intro: "Merci{name} ! Votre message nous est bien parvenu — nous répondrons au plus vite (souvent le jour même).", echo: "Votre message", footer: "À bientôt chez SpabiNext !" },
    table: { subject: "Demande de table reçue 🪑", title: "Demande de table reçue", intro: "Merci{name} ! Nous avons reçu votre demande de table. Nous la confirmerons au plus vite par téléphone ou e-mail.", echo: "Votre demande", footer: "À bientôt à Santa Teresa Gallura !" },
  },
  de: {
    message: { subject: "Wir haben deine Nachricht erhalten 💌", title: "Nachricht erhalten", intro: "Danke{name}! Deine Nachricht ist angekommen — wir antworten so schnell wie möglich (meist noch am selben Tag).", echo: "Deine Nachricht", footer: "Bis bald bei SpabiNext!" },
    table: { subject: "Tischanfrage erhalten 🪑", title: "Tischanfrage erhalten", intro: "Danke{name}! Wir haben deine Tischanfrage erhalten. Wir bestätigen sie so schnell wie möglich per Telefon oder E-Mail.", echo: "Deine Anfrage", footer: "Wir freuen uns auf dich in Santa Teresa Gallura!" },
  },
};

/** Potwierdzenie dla KLIENTA (jego język): wiadomość albo prośba o stolik. */
export function renderContactEmail(
  locale: string,
  kind: ContactKind,
  opts: { name?: string | null; body: string; detailsLabel?: string | null }
): { subject: string; html: string } {
  const loc = (EMAIL_LOCALES as string[]).includes(locale) ? (locale as EmailLocale) : "en";
  const c = CONTACT_FORM[loc][kind];
  const ct = CONTACT[loc];
  const intro = c.intro.replace("{name}", opts.name ? `, ${esc(opts.name)}` : "");
  const icon = kind === "table" ? "🪑" : "💌";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@keyframes spabiPop{0%{transform:scale(.8)}60%{transform:scale(1.12)}100%{transform:scale(1)}}.spabi-card{animation:spabiPop .5s ease-out both}</style></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" class="spabi-card" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:22px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.14)">
      <tr><td style="background:${BRAND.red};padding:22px 28px" align="center"><div style="font-size:26px;font-weight:900;letter-spacing:4px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">${BRAND.name}</div></td></tr>
      <tr><td style="padding:28px">
        <div style="font-size:44px;line-height:1;text-align:center">${icon}</div>
        <h1 style="margin:12px 0 8px;font-size:24px;color:${BRAND.red};text-align:center">${esc(c.title)}</h1>
        <p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:${BRAND.ink};text-align:center">${intro}</p>
        ${opts.detailsLabel ? `<div style="text-align:center;margin:0 0 14px"><span style="display:inline-block;background:${BRAND.yellow};color:${BRAND.ink};border-radius:999px;padding:6px 14px;font-weight:bold;font-size:13px">${esc(opts.detailsLabel)}</span></div>` : ""}
        <div style="margin:0 auto;max-width:460px;background:#fff;border-left:4px solid ${BRAND.red};border-radius:10px;padding:16px 18px;font-size:15px;line-height:1.5;color:${BRAND.ink}">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:rgba(43,19,15,0.5);margin-bottom:6px">${esc(c.echo)}</div>
          ${esc(opts.body).replace(/\n/g, "<br>")}
        </div>
        <div style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(43,19,15,0.12);text-align:center;font-size:13px;line-height:1.6;color:rgba(43,19,15,0.7)">
          ${esc(ct.reply)} <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:${BRAND.red};font-weight:bold;text-decoration:none">${esc(BRAND.phone)}</a><br>
          <a href="mailto:${BRAND.email}" style="color:${BRAND.red};text-decoration:none">${esc(BRAND.email)}</a>
        </div>
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:20px 28px" align="center">
        <div style="color:${BRAND.cream};font-size:14px;margin-bottom:6px">${esc(c.footer)}</div>
        <div style="color:rgba(236,226,206,0.7);font-size:12px">${esc(BRAND.address)} · <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.phone)}</a></div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: c.subject, html };
}

/** Powiadomienie dla WŁAŚCICIELA (zawsze po włosku): treść IT + oryginał klienta. */
export function renderContactOwnerEmail(opts: {
  kind: ContactKind;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  bodyIt: string;
  bodyOriginal?: string | null;
  lang?: string | null;
  people?: string | null;
  whenLabel?: string | null;
}): { subject: string; html: string } {
  const isTable = opts.kind === "table";
  const title = isTable ? "🪑 Richiesta tavolo dal sito" : "💌 Nuovo messaggio dal sito";
  const row = (icon: string, label: string, val: string) =>
    `<tr><td style="padding:5px 0;color:${BRAND.ink};font-size:15px">${icon} <b>${esc(label)}</b> ${val}</td></tr>`;
  const infoRows =
    (opts.name ? row("👤", "Nome:", esc(opts.name)) : "") +
    (opts.phone ? row("📞", "Tel:", `<a href="tel:${esc(opts.phone.replace(/\s/g, ""))}" style="color:${BRAND.red};text-decoration:none">${esc(opts.phone)}</a>`) : "") +
    (opts.email ? row("✉️", "E-mail:", `<a href="mailto:${esc(opts.email)}" style="color:${BRAND.red};text-decoration:none">${esc(opts.email)}</a>`) : "") +
    (opts.people ? row("👥", "Persone:", esc(opts.people)) : "") +
    (opts.whenLabel ? row("🕒", "Quando:", esc(opts.whenLabel)) : "") +
    (opts.lang ? row("🌐", "Lingua cliente:", esc(opts.lang.toUpperCase())) : "");
  const original =
    opts.bodyOriginal && opts.bodyOriginal.trim() !== opts.bodyIt.trim()
      ? `<div style="margin-top:10px;font-size:13px;color:rgba(43,19,15,0.55)"><b>Originale:</b><br>${esc(opts.bodyOriginal).replace(/\n/g, "<br>")}</div>`
      : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.12)">
      <tr><td style="background:${isTable ? BRAND.yellow : BRAND.red};padding:20px 28px" align="center"><div style="font-size:22px;font-weight:900;letter-spacing:3px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${isTable ? BRAND.ink : BRAND.cream}">${title}</div></td></tr>
      <tr><td style="padding:26px">
        <table role="presentation" width="100%">${infoRows}</table>
        <div style="margin-top:14px;background:#fff;border-left:4px solid ${BRAND.red};border-radius:10px;padding:14px 16px;font-size:15px;line-height:1.5;color:${BRAND.ink}">
          🇮🇹 ${esc(opts.bodyIt).replace(/\n/g, "<br>")}
          ${original}
        </div>
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:14px 28px" align="center"><div style="color:rgba(236,226,206,0.8);font-size:12px">SpabiNext — modulo contatti</div></td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: isTable ? `🪑 Richiesta tavolo — ${opts.name ?? "cliente"}` : `💌 Messaggio dal sito — ${opts.name ?? "cliente"}`, html };
}

// ============================================================
// PODZIĘKOWANIE ZA OPINIĘ — mail do klienta (w jego języku),
// wysyłany zaraz po dodaniu opinii na stronie
// ============================================================

const REVIEW_THANKS: Record<
  EmailLocale,
  { subject: string; title: string; intro: string; ps: string; footer: string }
> = {
  it: {
    subject: "Grazie per la tua recensione! ⭐",
    title: "Grazie di cuore!",
    intro: "Grazie{name} per aver lasciato la tua recensione — la leggiamo davvero, tutta la squadra. Commenti come il tuo ci aiutano a fare la pizza ancora meglio.",
    ps: "Se ti va, raccontalo anche su Google — per una piccola pizzeria vale tantissimo.",
    footer: "A presto da SpabiNext!",
  },
  pl: {
    subject: "Dziękujemy za opinię! ⭐",
    title: "Dzięki wielkie!",
    intro: "Dziękujemy{name} za zostawienie opinii — czytamy je naprawdę, całą ekipą. Takie komentarze pomagają nam robić pizzę jeszcze lepiej.",
    ps: "Jeśli masz chwilę, napisz też na Google — dla małej pizzerii to ogromna pomoc.",
    footer: "Do zobaczenia w SpabiNext!",
  },
  en: {
    subject: "Thanks for your review! ⭐",
    title: "Thank you!",
    intro: "Thanks{name} for leaving a review — the whole team really does read them. Comments like yours help us make the pizza even better.",
    ps: "If you have a minute, share it on Google too — it means a lot to a small pizzeria.",
    footer: "See you at SpabiNext!",
  },
  es: {
    subject: "¡Gracias por tu opinión! ⭐",
    title: "¡Muchas gracias!",
    intro: "Gracias{name} por dejar tu opinión — todo el equipo las lee de verdad. Comentarios como el tuyo nos ayudan a hacer la pizza aún mejor.",
    ps: "Si tienes un minuto, cuéntalo también en Google — para una pizzería pequeña significa muchísimo.",
    footer: "¡Nos vemos en SpabiNext!",
  },
  fr: {
    subject: "Merci pour votre avis ! ⭐",
    title: "Merci beaucoup !",
    intro: "Merci{name} d'avoir laissé votre avis — toute l'équipe les lit vraiment. Des commentaires comme le vôtre nous aident à faire une pizza encore meilleure.",
    ps: "Si vous avez une minute, dites-le aussi sur Google — pour une petite pizzeria, ça compte énormément.",
    footer: "À bientôt chez SpabiNext !",
  },
  de: {
    subject: "Danke für deine Bewertung! ⭐",
    title: "Vielen Dank!",
    intro: "Danke{name}, dass du eine Bewertung hinterlassen hast — das ganze Team liest sie wirklich. Kommentare wie deiner helfen uns, die Pizza noch besser zu machen.",
    ps: "Wenn du eine Minute hast, erzähl es auch auf Google — für eine kleine Pizzeria bedeutet das sehr viel.",
    footer: "Bis bald bei SpabiNext!",
  },
};

/** Podziękowanie za opinię (język klienta) + gwiazdki, które zostawił. */
export function renderReviewThanksEmail(
  locale: string,
  opts: { name?: string | null; rating: number; body: string }
): { subject: string; html: string } {
  const loc = (EMAIL_LOCALES as string[]).includes(locale) ? (locale as EmailLocale) : "en";
  const c = REVIEW_THANKS[loc];
  const ct = CONTACT[loc];
  const intro = c.intro.replace("{name}", opts.name ? `, ${esc(opts.name)}` : "");
  const stars = "★".repeat(Math.max(1, Math.min(5, opts.rating))) + "☆".repeat(5 - Math.max(1, Math.min(5, opts.rating)));
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@keyframes spabiPop{0%{transform:scale(.8)}60%{transform:scale(1.12)}100%{transform:scale(1)}}.spabi-card{animation:spabiPop .5s ease-out both}</style></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:'Barlow Semi Condensed','Segoe UI',Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" style="background:${BRAND.cream};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="600" class="spabi-card" style="max-width:600px;width:100%;background:${BRAND.creamSoft};border-radius:22px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.14)">
      <tr><td style="background:${BRAND.red};padding:22px 28px" align="center"><div style="font-size:26px;font-weight:900;letter-spacing:4px;text-transform:uppercase;font-family:'Oswald','Arial Narrow',Arial,sans-serif;color:${BRAND.cream}">${BRAND.name}</div></td></tr>
      <tr><td style="padding:28px" align="center">
        <div style="font-size:44px;line-height:1">🍕</div>
        <h1 style="margin:12px 0 8px;font-size:26px;color:${BRAND.red}">${esc(c.title)}</h1>
        <div style="font-size:30px;color:${BRAND.yellow};letter-spacing:4px;margin:6px 0 14px">${stars}</div>
        <p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:${BRAND.ink};text-align:center">${intro}</p>
        <div style="margin:0 auto;max-width:460px;background:#fff;border-left:4px solid ${BRAND.yellow};border-radius:10px;padding:14px 16px;font-size:15px;line-height:1.5;color:${BRAND.ink};text-align:left">
          ${esc(opts.body).replace(/\n/g, "<br>")}
        </div>
        <p style="margin:18px 0 0;font-size:14px;line-height:1.5;color:rgba(43,19,15,0.7)">${esc(c.ps)}</p>
        <div style="margin-top:20px">
          <a href="${BRAND.mapsUrl}" style="display:inline-block;background:${BRAND.creamSoft};color:${BRAND.ink};text-decoration:none;border:2px solid ${BRAND.ink};border-radius:999px;padding:10px 20px;font-weight:bold;font-size:14px">📍 ${esc(ct.directions)}</a>
        </div>
      </td></tr>
      <tr><td style="background:${BRAND.ink};padding:20px 28px" align="center">
        <div style="color:${BRAND.cream};font-size:14px;margin-bottom:6px">${esc(c.footer)}</div>
        <div style="color:rgba(236,226,206,0.7);font-size:12px">${esc(BRAND.address)} · <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:rgba(236,226,206,0.9);text-decoration:none">${esc(BRAND.phone)}</a></div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: c.subject, html };
}
