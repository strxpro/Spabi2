// ============================================================
// Wspólny widok Telegrama dla kuchni: ładny tekst zamówienia + guziki
// zależne od stanu. Używane przez /api/order/status i /api/email-template,
// żeby każda trasa w Make była identyczna (guziki dobierają się same).
// ============================================================

export const STATUS_IT: Record<string, string> = {
  pending: "Nuovo",
  preparing: "In preparazione 🔥",
  ready: "Pronto 🍕",
  done: "Ritirato ✅",
  cancelled: "Annullato ❌",
};

/** zdarzenie e-maila (event) → stan zamówienia (status) */
export const EVENT_TO_STATUS: Record<string, string> = {
  received: "pending",
  code: "pending",
  preparing: "preparing",
  ready: "ready",
  cancelled: "cancelled",
};

export type TgOrder = {
  code: string;
  status?: string | null;
  customer_name?: string | null;
  phone?: string | null;
  items?: { name: string; qty: number; price?: string | null }[] | null;
  note_it?: string | null;
  note?: string | null;
  pickup_at?: string | null;
  wants_time?: boolean | null;
};

/** Guziki pod wiadomością zależnie od stanu (JSON string dla Telegrama). */
export function buildReplyMarkup(status: string, code: string): string {
  const B = (text: string, data: string) => ({ text, callback_data: `${data}_${code}` });
  let rows: { text: string; callback_data: string }[][];
  switch (status) {
    case "preparing":
      rows = [[B("🔔 Pronto", "pronto")], [B("💬 Messaggio", "messaggio"), B("❌ Annulla", "annulla")]];
      break;
    case "ready":
      rows = [[B("✅ Ritirato", "ritirato")], [B("💬 Messaggio", "messaggio"), B("❌ Annulla", "annulla")]];
      break;
    case "cancelled":
      rows = [[B("♻️ Ripristina", "ripristina"), B("💬 Messaggio", "messaggio")]];
      break;
    case "done":
      rows = [[B("💬 Messaggio", "messaggio")]];
      break;
    default: // pending
      rows = [[B("✅ Accetta", "accetta")], [B("❌ Annulla", "annulla")]];
  }
  return JSON.stringify({ inline_keyboard: rows });
}

/** Ładny, przejrzysty tekst dla kuchni (Telegram), z aktualnym stanem. */
export function buildCaption(o: TgOrder): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const items = (o.items ?? []).map((l) => `• ${l.qty}× ${l.name}`).join("\n") || "—";
  let ritiro = "Subito";
  if (o.wants_time && o.pickup_at) {
    const d = new Date(o.pickup_at);
    ritiro = `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const status = o.status ?? "pending";
  const lines = [
    `🍕 Ordine #${o.code}`,
    `━━━━━━━━━━`,
    items,
    ``,
    `👤 ${o.customer_name || "—"}`,
    o.phone ? `📞 ${o.phone}` : "",
    `🕒 Ritiro: ${ritiro}`,
  ];
  const note = o.note_it || o.note;
  if (note) lines.push(`💬 Note: ${String(note).replace(/\n/g, " ")}`);
  lines.push(`━━━━━━━━━━`, `📌 Stato: ${STATUS_IT[status] ?? status}`);
  return lines.filter((l) => l !== "").join("\n");
}
