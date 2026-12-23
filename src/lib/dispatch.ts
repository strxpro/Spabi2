import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { notifyChatId, sendText, telegramConfigured, esc } from "./bot/telegram";

/**
 * WYSYŁKA: e-maile i Telegram w jednym miejscu.
 *
 * Dziś działa Make, dokładnie jak dotąd. Żeby się od niego uwolnić, wystarczy dodać na Vercelu
 *   SMTP_USER  adres skrzynki, np. na Gmailu
 *   SMTP_PASS  hasło do aplikacji (Gmail → Konto → Bezpieczeństwo → Hasła do aplikacji)
 * Wtedy strona sama wysyła e-maile, a powiadomienia idą prosto z bota, bez Make.
 * Inna poczta niż Gmail: dodatkowo SMTP_HOST i SMTP_PORT. OWNER_EMAIL = skrzynka lokalu.
 */

export const directMail = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

let transport: Transporter | null = null;
function mailer() {
  const port = Number(process.env.SMTP_PORT || 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transport;
}

async function mail(to: string, subject: string, html: string, replyTo?: string) {
  await mailer().sendMail({ from: `"Spabi Next" <${process.env.SMTP_USER}>`, to, subject, html, replyTo });
}

export type Outgoing = {
  event: string;
  email?: string | null;
  /** odbiorca w wiadomościach czatu */
  to?: string | null;
  replyTo?: string;
  emailSubject?: string | null;
  emailHtml?: string | null;
  ownerSubject?: string | null;
  ownerHtml?: string | null;
  telegramText?: string | null;
  [k: string]: unknown;
};

/** `hook` = adres scenariusza Make używany, dopóki nie ma własnej poczty. */
export async function dispatch(p: Outgoing, hook = process.env.NEXT_PUBLIC_MAKE_ORDER_WEBHOOK): Promise<boolean> {
  if (directMail()) {
    const jobs: Promise<unknown>[] = [];
    const to = p.to || p.email;
    if (to && p.emailSubject && p.emailHtml) jobs.push(mail(to, p.emailSubject, p.emailHtml, p.replyTo));
    const owner = process.env.OWNER_EMAIL || process.env.SMTP_USER!;
    if (p.ownerSubject && p.ownerHtml) jobs.push(mail(owner, p.ownerSubject, p.ownerHtml, p.email ?? undefined));
    const chat = notifyChatId();
    if (p.telegramText && telegramConfigured() && chat) {
      // teksty dla Make używają *gwiazdek*, a bot pisze w HTML
      jobs.push(sendText(chat, esc(p.telegramText).replace(/\*([^*\n]+)\*/g, "<b>$1</b>")));
    }
    if (jobs.length) {
      const done = await Promise.allSettled(jobs);
      for (const d of done) if (d.status === "rejected") console.error("[dispatch]", p.event, d.reason);
      return done.some((d) => d.status === "fulfilled");
    }
  }
  if (!hook) return false;
  try {
    const r = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) });
    return r.ok;
  } catch (e) {
    console.error("[dispatch] Make", p.event, e);
    return false;
  }
}
