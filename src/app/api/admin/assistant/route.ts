import { adminClient, isAuthorized } from "@/lib/adminServer";
import { applyPending, closePending, runAgent } from "@/lib/bot/agent";
import { aiConfigured, transcribe } from "@/lib/bot/groq";

/**
 * GŁOS W PANELU: ten sam asystent, który odpowiada na Telegramie.
 * multipart { audio } albo JSON { text }          → { heard, html, pending }
 * JSON { action: "confirm" | "cancel" }           → wykonuje albo porzuca przygotowaną listę zmian
 * Nic nie zmienia się na stronie, dopóki ktoś nie dotknie „Conferma".
 */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Osobna rozmowa panelu (czaty Telegrama mają własne numery, nigdy −1). */
const PANEL_CHAT = -1;

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const origin = new URL(request.url).origin;

  let text = "";
  let heard = "";
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    if (!process.env.GROQ_API_KEY) return Response.json({ ok: false, error: "no-ai" }, { status: 503 });
    const f = (await request.formData()).get("audio");
    if (!(f instanceof File) || f.size < 800) return Response.json({ ok: false, error: "no-audio" }, { status: 400 });
    if (f.size > 4_000_000) return Response.json({ ok: false, error: "audio-too-long" }, { status: 413 });
    heard = await transcribe(await f.arrayBuffer(), f.name || "voce.webm").catch(() => "");
    if (!heard) return Response.json({ ok: false, error: "not-heard" }, { status: 422 });
    text = heard;
  } else {
    const b = (await request.json().catch(() => ({}))) as { text?: string; action?: string };
    if (b.action === "confirm") return Response.json({ ok: true, html: await applyPending(db, PANEL_CHAT, origin), pending: false });
    if (b.action === "cancel") {
      await closePending(db, PANEL_CHAT, "CANCELLED");
      return Response.json({ ok: true, html: "Annullato: sul sito non è cambiato niente.", pending: false });
    }
    text = String(b.text ?? "").trim().slice(0, 2000);
  }
  if (!text) return Response.json({ ok: false, error: "empty" }, { status: 400 });
  if (!(await aiConfigured())) return Response.json({ ok: false, error: "no-ai" }, { status: 503 });
  try {
    const a = await runAgent({ db, chatId: PANEL_CHAT, origin, text });
    return Response.json({ ok: true, heard, html: a.text, pending: a.pending });
  } catch (e) {
    console.error("[assistant]", e);
    return Response.json({ ok: false, heard, error: "ai-busy" }, { status: 503 });
  }
}
