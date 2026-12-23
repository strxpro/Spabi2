import { adminClient } from "@/lib/adminServer";

/**
 * Szybka opinia z maila: klient klika gwiazdkę → GET zapisuje ocenę i pokazuje
 * ładną stronę „dziękujemy" z opcjonalnym polem na komentarz (POST dopisuje treść).
 * Opinie trafiają jako niezatwierdzone (approved=false) → moderacja w adminie.
 */
export const dynamic = "force-dynamic";

const L = ["it", "pl", "en", "es", "fr", "de"] as const;
type L6 = Record<(typeof L)[number], string>;
const pick = (m: L6, lang: string) => m[(L as readonly string[]).includes(lang) ? (lang as (typeof L)[number]) : "en"];

const TXT = {
  thanks: { it: "Grazie per la tua valutazione!", pl: "Dziękujemy za ocenę!", en: "Thanks for your rating!", es: "¡Gracias por tu valoración!", fr: "Merci pour votre note !", de: "Danke für deine Bewertung!" } as L6,
  add: { it: "Vuoi aggiungere un commento? (facoltativo)", pl: "Chcesz dodać komentarz? (opcjonalnie)", en: "Want to add a comment? (optional)", es: "¿Quieres añadir un comentario? (opcional)", fr: "Ajouter un commentaire ? (facultatif)", de: "Kommentar hinzufügen? (optional)" } as L6,
  send: { it: "Invia", pl: "Wyślij", en: "Send", es: "Enviar", fr: "Envoyer", de: "Senden" } as L6,
  done: { it: "Grazie! La tua recensione è stata inviata. 🍕", pl: "Dziękujemy! Twoja opinia została wysłana. 🍕", en: "Thank you! Your review has been sent. 🍕", es: "¡Gracias! Tu reseña ha sido enviada. 🍕", fr: "Merci ! Votre avis a été envoyé. 🍕", de: "Danke! Deine Bewertung wurde gesendet. 🍕" } as L6,
};

const page = (inner: string) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SpabiNext</title></head>
<body style="margin:0;background:#ece2ce;font-family:Arial,Helvetica,sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center">
  <div style="max-width:440px;width:92%;background:#f3ebda;border-radius:22px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.14);text-align:center">
    <div style="background:#e1322a;padding:20px;color:#ece2ce;font-weight:900;font-size:24px;letter-spacing:1px">SpabiNext</div>
    <div style="padding:28px">${inner}</div>
  </div>
</body></html>`;

function html(body: string, status = 200) {
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const stars = Math.min(5, Math.max(1, Number(url.searchParams.get("stars") ?? "5") || 5));
  const lang = url.searchParams.get("lang") ?? "en";
  const db = adminClient();
  let id: number | null = null;
  if (db && code) {
    const { data: ord } = await db.from("orders").select("customer_name").eq("code", code).limit(1);
    const author = ((ord?.[0] as { customer_name?: string } | undefined)?.customer_name || "Cliente").slice(0, 60);
    const { data: rev } = await db
      .from("reviews")
      .insert({ author, rating: stars, body: "", source: "customer", approved: false })
      .select("id")
      .single();
    id = (rev as { id?: number } | null)?.id ?? null;
  }
  const starRow = "★".repeat(stars) + "☆".repeat(5 - stars);
  return html(
    page(`
      <div style="font-size:34px;color:#f4c420;letter-spacing:4px">${starRow}</div>
      <h1 style="margin:14px 0 6px;font-size:22px;color:#e1322a">${pick(TXT.thanks, lang)}</h1>
      <p style="margin:0 0 16px;font-size:14px;color:#2b130f">${pick(TXT.add, lang)}</p>
      <form method="POST" action="/api/reviews/quick">
        <input type="hidden" name="id" value="${id ?? ""}">
        <input type="hidden" name="lang" value="${lang}">
        <textarea name="body" rows="3" style="width:100%;box-sizing:border-box;border:2px solid rgba(43,19,15,0.15);border-radius:14px;padding:12px;font-size:15px;outline:none" placeholder="..."></textarea>
        <button type="submit" style="margin-top:12px;background:#e1322a;color:#ece2ce;border:0;border-radius:999px;padding:12px 26px;font-weight:bold;font-size:15px;cursor:pointer">${pick(TXT.send, lang)}</button>
      </form>`)
  );
}

export async function POST(request: Request) {
  let id = "";
  let body = "";
  let lang = "en";
  try {
    const form = await request.formData();
    id = String(form.get("id") ?? "");
    body = String(form.get("body") ?? "").trim().slice(0, 1000);
    lang = String(form.get("lang") ?? "en");
  } catch {
    /* ignore */
  }
  const db = adminClient();
  if (db && id && body) {
    await db.from("reviews").update({ body }).eq("id", Number(id));
  }
  return html(page(`<div style="font-size:44px">🍕</div><h1 style="margin:12px 0;font-size:22px;color:#e1322a">${pick(TXT.done, lang)}</h1>`));
}
