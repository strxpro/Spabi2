import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "@/i18n/config";
import { DEFAULT_INFO } from "@/content/model";
import { directMail, dispatch } from "./dispatch";
import { DEMO } from "./supabaseConfig";

/**
 * E-MAILE do gości: jeden układ, trzy treści (kod, powitanie, nowość), sześć języków.
 * Tabele i style w środku, bo tak rozumieją je Gmail, Outlook i telefony.
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
type L6 = Record<Locale, string>;
const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({ it, pl, en, es, fr, de });

const W = {
  codeS: t("{c} è il tuo codice", "{c} to Twój kod", "{c} is your code", "{c} es tu código", "{c} est ton code", "{c} ist dein Code"),
  codeH: t("Sei tu?", "To Ty?", "Is that you?", "¿Eres tú?", "C’est bien toi ?", "Bist du es?"),
  codeB: t("Scrivi questo codice sul sito. Vale 15 minuti.", "Wpisz ten kod na stronie. Działa 15 minut.", "Type this code on the site. It works for 15 minutes.", "Escribe este código en la web. Vale 15 minutos.", "Entre ce code sur le site. Il est valable 15 minutes.", "Gib diesen Code auf der Seite ein. Er gilt 15 Minuten."),
  codeF: t("Non hai chiesto nulla? Ignora questa e-mail.", "To nie Ty? Zignoruj tę wiadomość.", "Didn’t ask for it? Just ignore this email.", "¿No lo has pedido? Ignora este correo.", "Tu n’as rien demandé ? Ignore cet e-mail.", "Nichts angefordert? Dann ignoriere diese E-Mail."),
  helloS: t("Benvenuto a tavola", "Witaj przy stole", "Welcome to the table", "Bienvenido a la mesa", "Bienvenue à table", "Willkommen am Tisch"),
  helloH: t("C’è posto per te.", "Mamy dla Ciebie miejsce.", "We saved you a seat.", "Hay sitio para ti.", "On t’a gardé une place.", "Dein Platz ist reserviert."),
  helloB: t("Ti scriviamo solo di quello che hai scelto:", "Napiszemy tylko o tym, co wybierasz:", "We only write about what you picked:", "Solo te escribimos de lo que elegiste:", "On t’écrit seulement pour ce que tu as choisi :", "Wir schreiben dir nur zu deiner Auswahl:"),
  menu: t("Vedi il menù", "Zobacz menu", "See the menu", "Ver el menú", "Voir le menu", "Zur Karte"),
  prefs: t("Cambia argomenti", "Zmień tematy", "Change topics", "Cambiar temas", "Changer les sujets", "Themen ändern"),
  stop: t("Non voglio più e-mail", "Nie chcę już e-maili", "No more emails please", "No quiero más correos", "Je ne veux plus d’e-mails", "Keine E-Mails mehr"),
};
export const TOPICS = {
  new: t("Piatti nuovi", "Nowe dania", "New dishes", "Platos nuevos", "Nouveaux plats", "Neue Gerichte"),
  offer: t("Offerte", "Okazje", "Offers", "Ofertas", "Offres", "Angebote"),
  event: t("Serate ed eventi", "Wieczory i wydarzenia", "Nights and events", "Noches y eventos", "Soirées et événements", "Abende und Events"),
  hours: t("Orari e chiusure", "Godziny i przerwy", "Hours and closures", "Horarios y cierres", "Horaires et fermetures", "Zeiten und Pausen"),
} as const;
export type Topic = keyof typeof TOPICS;
export const isTopic = (v: unknown): v is Topic => typeof v === "string" && v in TOPICS;

const FONT = "'Trebuchet MS','Avenir Next',Avenir,'Segoe UI',Helvetica,Arial,sans-serif";
const abs = (origin: string, u: string) => (/^https?:/.test(u) ? u : `${origin}${u}`);

function shell(o: { origin: string; lang: Locale; pre: string; photo?: string; tint?: string; body: string; foot: string }) {
  const tint = o.tint ?? "#d5121e";
  return `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#fff1ec;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff1ec"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fffaf7;border-radius:26px;overflow:hidden">
<tr><td align="center" style="background:${tint};padding:26px 24px ${o.photo ? "118px" : "26px"}"><img src="${o.origin}/img/logo-notte.webp" width="236" alt="Spabi Next" style="display:block;width:236px;max-width:70%;height:auto;border:0;color:#fff;font:700 28px ${FONT}"></td></tr>
${o.photo ? `<tr><td align="center" style="padding:0"><div style="margin-top:-104px"><img src="${esc(abs(o.origin, o.photo))}" width="230" alt="" style="display:block;width:230px;height:auto;border:0;margin:0 auto"></div></td></tr>` : ""}
<tr><td style="padding:${o.photo ? "14px" : "34px"} 34px 34px;font:400 17px/1.55 ${FONT};color:#21090b">${o.body}</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td align="center" style="padding:20px 24px;font:400 13px/1.6 ${FONT};color:#7a5a55">${o.foot}</td></tr></table>
</td></tr></table></body></html>`;
}
const h1 = (s: string) => `<h1 style="margin:0 0 12px;font:800 32px/1.08 ${FONT};letter-spacing:-.02em;color:#d5121e">${esc(s)}</h1>`;
const btn = (href: string, s: string) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 0"><tr><td style="background:#d5121e;border-radius:14px"><a href="${esc(href)}" style="display:inline-block;padding:15px 26px;font:700 17px ${FONT};color:#fff;text-decoration:none">${esc(s)}</a></td></tr></table>`;
const place = `${DEFAULT_INFO.street}, ${DEFAULT_INFO.city.replace(/^\d+\s*/, "")}<br><a href="tel:${DEFAULT_INFO.phone.replace(/\s/g, "")}" style="color:#7a5a55">${DEFAULT_INFO.phone}</a>`;

export type Mail = { kind: "code" | "hello" | "news" | "reply"; subject: string; html: string };

export const codeMail = (origin: string, lang: Locale, code: string): Mail => ({
  kind: "code",
  subject: W.codeS[lang].replace("{c}", code),
  html: shell({
    origin, lang, pre: W.codeB[lang],
    body: `${h1(W.codeH[lang])}<p style="margin:0 0 20px">${esc(W.codeB[lang])}</p>
<div style="background:#ffcfc7;border-radius:18px;padding:20px 10px;text-align:center;font:800 42px/1 'Courier New',monospace;letter-spacing:.24em;text-indent:.24em;color:#21090b">${esc(code)}</div>`,
    foot: `${esc(W.codeF[lang])}<br><br>${place}`,
  }),
});

const links = (origin: string, lang: Locale, token: string) =>
  `<a href="${origin}/?news=${token}#novita" style="color:#7a5a55">${esc(W.prefs[lang])}</a> &nbsp; <a href="${origin}/?news=${token}&amp;stop=1#novita" style="color:#7a5a55">${esc(W.stop[lang])}</a>`;

export const helloMail = (origin: string, lang: Locale, topics: Topic[], token: string): Mail => ({
  kind: "hello",
  subject: W.helloS[lang],
  html: shell({
    origin, lang, pre: W.helloB[lang], photo: "/img/pizza-1.webp", tint: "#0f4a35",
    body: `${h1(W.helloH[lang])}<p style="margin:0 0 14px">${esc(W.helloB[lang])}</p>
${topics.map((k) => `<div style="border-top:1px solid #f0d9d2;padding:11px 0;font-weight:700">${esc(TOPICS[k][lang])}</div>`).join("")}${btn(`${origin}/#menu`, W.menu[lang])}`,
    foot: `${links(origin, lang, token)}<br><br>${place}`,
  }),
});

export const newsMail = (origin: string, lang: Locale, n: { title: string; text: string; photo?: string | null; price?: string; oldPrice?: string }, token: string): Mail => ({
  kind: "news",
  subject: n.title,
  html: shell({
    origin, lang, pre: n.text, photo: n.photo || undefined,
    body: `${h1(n.title)}<p style="margin:0">${esc(n.text).replace(/\n/g, "<br>")}</p>
${n.price ? `<p style="margin:16px 0 0;font:800 26px ${FONT}">${esc(n.price)}${n.oldPrice ? ` <span style="font:400 18px ${FONT};color:#a5857f;text-decoration:line-through">${esc(n.oldPrice)}</span>` : ""}</p>` : ""}${btn(`${origin}/#menu`, W.menu[lang])}`,
    foot: `${links(origin, lang, token)}<br><br>${place}`,
  }),
});

export const replyMail = (origin: string, lang: Locale, text: string): Mail => ({
  kind: "reply",
  subject: "Spabi Next",
  html: shell({ origin, lang, pre: text, body: `<p style="margin:0">${esc(text).replace(/\n/g, "<br>")}</p>${btn(`${origin}/?chat=1`, "Chat")}`, foot: place }),
});

/** Czy strona potrafi teraz wysłać e-mail (własna skrzynka albo Make). */
export const canMail = () => directMail() || Boolean(process.env.NEXT_PUBLIC_MAKE_ORDER_WEBHOOK);

/** Wysyła i zostawia ślad w panelu (`bare` = bez treści, gdy ten sam e-mail już tam jest). W demo nic nie wychodzi, e-mail widać tylko w panelu. */
export async function sendMail(db: SupabaseClient, to: string, m: Mail, bare = false): Promise<boolean> {
  const ok = DEMO && !canMail() ? true : await dispatch({ event: `site-${m.kind}`, email: to, emailSubject: m.subject, emailHtml: m.html }).catch(() => false);
  // kod jest tajny, więc w archiwum zostaje bez treści
  await db.from("outbox").insert({ kind: m.kind, to_email: to, subject: m.kind === "code" ? "Codice" : m.subject, html: m.kind === "code" || bare ? null : m.html, status: DEMO && !canMail() ? "demo" : ok ? "sent" : "error" });
  return ok;
}
