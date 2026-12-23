"use client";

import { useEffect, useRef, useState } from "react";

/**
 * MODIFICA A VOCE: tieni il telefono, di' cosa cambiare, leggi l'elenco, conferma.
 * È lo stesso assistente del bot Telegram. Prima di „Conferma" non cambia niente.
 */

type Turn = { me?: string; html?: string; err?: string };
const EX = [
  "Metti la Diavola a 9 euro e 50",
  "Lunedì siamo chiusi",
  "Togli la Capricciosa per oggi",
  "Cambia il titolo in: Benvenuti a casa nostra",
  "Nascondi la sezione Quanta fame hai",
  "Blocca il sito",
];
const ERR: Record<string, string> = {
  "no-ai": "Manca la chiave dell'assistente (GROQ_API_KEY) sul server.",
  "no-service-key": "Manca SUPABASE_SERVICE_ROLE_KEY sul server.",
  "no-audio": "Registrazione troppo corta. Tocca, parla, tocca di nuovo.",
  "audio-too-long": "Registrazione troppo lunga. Dividila in due.",
  "not-heard": "Non ho capito. Riprova più vicino al telefono, oppure scrivi.",
  "ai-busy": "L'assistente è occupato. Riprova tra qualche secondo.",
};

/** Odpowiedź asystenta ma tylko <b> i <i>; wszystko inne pokazujemy jako zwykły tekst. */
const safe = (h: string) =>
  h.replace(/&(?!(amp|lt|gt);)/g, "&amp;").replace(/<(?!\/?(b|i)>)/g, "&lt;").replace(/\n/g, "<br>");

export default function VoiceDesk({ secret, onChanged }: { secret: string; onChanged: () => void }) {
  const [log, setLog] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [level, setLevel] = useState(0);
  const [text, setText] = useState("");
  const mr = useRef<MediaRecorder | null>(null);
  const stop = useRef<() => void>(() => {});
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => () => stop.current(), []);
  useEffect(() => {
    // klamry są ważne: nowsze Chrome zwraca z scrollIntoView obietnicę, a React wziąłby ją za sprzątanie
    if (log.length) void end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [log, busy]);

  const send = async (body: BodyInit, me?: string, json = true) => {
    setBusy(true);
    if (me) setLog((l) => [...l, { me }]);
    try {
      const r = await fetch("/api/admin/assistant", { method: "POST", headers: { "x-admin-secret": secret, ...(json ? { "content-type": "application/json" } : {}) }, body });
      const j = (await r.json()) as { ok: boolean; heard?: string; html?: string; pending?: boolean; error?: string };
      setLog((l) => [...l, ...(j.heard ? [{ me: j.heard }] : []), j.ok ? { html: j.html } : { err: ERR[j.error ?? ""] ?? "Qualcosa è andato storto. Riprova." }]);
      if (j.ok) setPending(Boolean(j.pending));
      return j.ok;
    } catch {
      setLog((l) => [...l, { err: "Nessuna connessione. Riprova." }]);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const record = async () => {
    if (rec) return mr.current?.stop();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setLog((l) => [...l, { err: "Il microfono è bloccato. Consentilo nelle impostazioni del browser, oppure scrivi qui sotto." }]);
      return;
    }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
    const m = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    const ac = new AudioContext();
    const an = ac.createAnalyser();
    an.fftSize = 256;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    const id = setInterval(() => {
      an.getByteTimeDomainData(buf);
      setLevel(Math.min(1, buf.reduce((s, v) => Math.max(s, Math.abs(v - 128)), 0) / 70));
    }, 60);
    const cap = setTimeout(() => m.state === "recording" && m.stop(), 90_000);
    const clean = () => {
      clearInterval(id);
      clearTimeout(cap);
      stream.getTracks().forEach((t) => t.stop());
      void ac.close().catch(() => {});
      stop.current = () => {};
    };
    stop.current = () => {
      m.onstop = null;
      if (m.state !== "inactive") m.stop();
      clean();
    };
    m.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    m.onstop = () => {
      clean();
      setRec(false);
      setLevel(0);
      const mime = (m.mimeType || "audio/webm").split(";")[0];
      const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
      const f = new FormData();
      f.append("audio", new File(chunks, `voce.${ext}`, { type: mime }));
      void send(f, undefined, false);
    };
    mr.current = m;
    m.start();
    setRec(true);
  };

  const decide = async (action: "confirm" | "cancel") => {
    setPending(false);
    if (await send(JSON.stringify({ action }))) onChanged();
  };
  const write = (t: string) => {
    if (!t.trim() || busy) return;
    setText("");
    void send(JSON.stringify({ text: t.trim() }), t.trim());
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
      <div className="grid place-items-center gap-4 rounded-[1.4rem] bg-pink p-7 text-center">
        <button
          type="button"
          onClick={() => void record()}
          disabled={busy}
          aria-pressed={rec}
          aria-label={rec ? "Ferma e invia" : "Parla"}
          className={`relative grid h-32 w-32 place-items-center rounded-full text-white transition-colors disabled:opacity-50 ${rec ? "bg-ink" : "bg-red"}`}
        >
          <span aria-hidden="true" className="absolute inset-0 rounded-full border-4 border-red transition-transform duration-75" style={{ transform: `scale(${rec ? 1.08 + level * 0.45 : 1})`, opacity: rec ? 0.8 : 0 }} />
          {rec ? (
            <span className="h-9 w-9 rounded-[0.5rem] bg-white" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
              <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
            </svg>
          )}
        </button>
        <p className="font-display text-2xl">{rec ? "Ti ascolto" : busy ? "Un attimo…" : "Di' cosa cambiare"}</p>
        <p className="text-[0.95rem]">{rec ? "Tocca di nuovo per inviare." : "Tocca, parla in italiano, tocca di nuovo. Prima di cambiare ti mostro l'elenco."}</p>
      </div>

      <div className="flex min-h-[22rem] flex-col rounded-[1.4rem] bg-white p-5">
        <div className="flex-1 space-y-3" aria-live="polite">
          {!log.length && (
            <>
              <p className="font-bold">Per esempio</p>
              <div className="flex flex-wrap gap-2">
                {EX.map((x) => <button key={x} type="button" onClick={() => write(x)} className="rounded-[0.8rem] bg-ink/5 px-3.5 py-2.5 text-left hover:bg-pink">{x}</button>)}
              </div>
            </>
          )}
          {log.map((t, i) =>
            t.me ? (
              <p key={i} className="ml-auto w-fit max-w-[85%] rounded-[1rem] bg-ink px-4 py-2.5 text-white">{t.me}</p>
            ) : t.err ? (
              <p key={i} role="alert" className="w-fit max-w-[90%] rounded-[1rem] bg-red px-4 py-2.5 text-white">{t.err}</p>
            ) : (
              <p key={i} className="w-fit max-w-[90%] rounded-[1rem] bg-cream-soft px-4 py-2.5 leading-relaxed" dangerouslySetInnerHTML={{ __html: safe(t.html ?? "") }} />
            )
          )}
          {busy && <p className="w-fit animate-pulse rounded-[1rem] bg-cream-soft px-4 py-2.5">Un attimo…</p>}
          {pending && !busy && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void decide("confirm")} className="btn !bg-basil">Conferma</button>
              <button type="button" onClick={() => void decide("cancel")} className="btn !bg-ink/10 !text-ink">Annulla</button>
            </div>
          )}
          <div ref={end} />
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); write(text); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Oppure scrivi qui" aria-label="Scrivi la modifica" className="min-w-0 flex-1 rounded-[0.8rem] border-2 border-ink/15 px-3.5 py-2.5 text-base outline-none focus:border-red" />
          <button type="submit" disabled={busy || !text.trim()} className="btn">Invia</button>
        </form>
      </div>
    </div>
  );
}
