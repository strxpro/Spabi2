"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { shrink, uploadPhoto } from "@/components/admin/SiteEditor";
import { Mark } from "@/components/site/Chat";
import type { PlanEdit, PlanField, PlanItem } from "@/lib/bot/plan";
import { dishPhoto, EMPTY_PLATE } from "@/lib/dishPhotos";
import type { MenuItem } from "@/lib/menuData";
import { ago, Icon, inp, plain, safe, soft, useDesk, usePoll } from "./ui";

/**
 * ROZMOWA Z ASYSTENTEM, ta sama co na Telegramie: co napiszesz tam, pojawia się tu, i odwrotnie.
 * Zmiany przychodzą jako karteczka: Modifica / Annulla / Conferma. Przed „Conferma" nic nie trafia na stronę.
 */
type Added = { id: number; name: string; cat: string; photo: string | null };
type Line =
  | { id: number; at: string; who: "me"; text: string; via: string; voice: boolean; photo?: string }
  | { id: number; at: string; who: "ai"; html: string; options: string[]; report: boolean }
  | { id: number; at: string; who: "plan"; status: "PENDING" | "DONE" | "CANCELLED"; items: PlanItem[]; errors: string[]; added: Added[] };

const ERR: Record<string, string> = {
  "no-ai": "L’AI non è ancora collegata: manca GROQ_API_KEY sul server.", "no-audio": "Troppo corto. Tocca, parla, tocca di nuovo.", "audio-too-long": "Troppo lungo, dividilo in due.",
  "not-heard": "Non ho capito, riprova più vicino al telefono.", "ai-busy": "L’assistente è occupato, riprova tra poco.", photo: "Foto non caricata, riprova.", slow: "Un attimo, troppo veloce.",
};
const EX = ["Diavola a 9,50 e Margherita a 7", "Aggiungi pizza Gallura: pomodoro, mozzarella, salsiccia, funghi, 12 euro, è una novità", "Lunedì siamo chiusi", "Metti un cartello: stasera musica dal vivo", "Mandami il riepilogo solo venerdì e sabato alle 23"];

export default function Assistant({ start }: { start?: string }) {
  const { api, secret, say } = useDesk();
  const [lines, setLines] = useState<Line[] | null>(null);
  const [tg, setTg] = useState(false);
  const [text, setText] = useState(start ?? "");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ text: string; photo?: string } | null>(null);
  const [pic, setPic] = useState<{ file: File; url: string } | null>(null);
  const [rec, setRec] = useState(false);
  const [level, setLevel] = useState(0);
  const [slow, setSlow] = useState(false);
  const v = useRef("");
  const mr = useRef<MediaRecorder | null>(null);
  const stop = useRef<() => void>(() => {});
  const drop = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const seen = useRef(0);

  const load = usePoll(async () => {
    const j = await api<{ v: string; same?: boolean; lines: Line[]; telegram: boolean }>(`/api/admin/assistant?v=${v.current}`);
    if (!j.ok || j.same) return;
    v.current = j.v;
    setLines(j.lines);
    setTg(j.telegram);
  }, 2600);

  useEffect(() => () => stop.current(), []);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [busy]);
  useEffect(() => {
    const n = (lines?.length ?? 0) + (busy ? 1 : 0) + (sent ? 1 : 0);
    if (n > seen.current) requestAnimationFrame(() => end.current?.scrollIntoView({ block: "end", behavior: seen.current ? "smooth" : "auto" }));
    seen.current = n;
  }, [lines, busy, sent]);

  const post = async (body: FormData | Record<string, unknown>, show: { text: string; photo?: string }) => {
    setBusy(true);
    setSent(show);
    const form = body instanceof FormData;
    const r = await fetch("/api/admin/assistant", { method: "POST", headers: { "x-admin-secret": secret, ...(form ? {} : { "content-type": "application/json" }) }, body: form ? body : JSON.stringify(body) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok: boolean; error?: string } | null;
    await load();
    setSent(null);
    setBusy(false);
    if (!j?.ok) say(ERR[j?.error ?? ""] ?? "Nessuna connessione, riprova.", true);
    return Boolean(j?.ok);
  };
  const send = async (t = text) => {
    const msg = t.trim();
    if ((!msg && !pic) || busy) return;
    setText("");
    if (!pic) return void post({ text: msg }, { text: msg });
    const f = new FormData();
    const small = await shrink(pic.file, 1600).catch(() => pic.file);
    f.append("photo", new File([small], "foto", { type: small.type }));
    f.append("text", msg);
    setPic(null);
    void post(f, { text: msg, photo: pic.url });
  };

  const record = async () => {
    if (rec) return mr.current?.stop();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return say("Il microfono è bloccato nelle impostazioni del telefono.", true);
    }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
    const m = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const parts: Blob[] = [];
    const ac = new AudioContext();
    const an = ac.createAnalyser();
    an.fftSize = 256;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    const id = setInterval(() => {
      an.getByteTimeDomainData(buf);
      setLevel(Math.min(1, buf.reduce((s, x) => Math.max(s, Math.abs(x - 128)), 0) / 64));
    }, 60);
    const cap = setTimeout(() => m.state === "recording" && m.stop(), 170_000);
    const clean = () => {
      clearInterval(id);
      clearTimeout(cap);
      stream.getTracks().forEach((t) => t.stop());
      void ac.close().catch(() => {});
      setRec(false);
      setLevel(0);
    };
    stop.current = () => {
      drop.current = true;
      if (m.state !== "inactive") m.stop();
    };
    drop.current = false;
    m.ondataavailable = (e) => e.data.size && parts.push(e.data);
    m.onstop = () => {
      clean();
      if (drop.current) return;
      const mime = m.mimeType || "audio/webm";
      const f = new FormData();
      f.append("audio", new File(parts, `voce.${mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm"}`, { type: mime }));
      void post(f, { text: "" });
    };
    mr.current = m;
    m.start(500);
    setRec(true);
    navigator.vibrate?.(15);
  };
  const cancelRec = () => {
    drop.current = true;
    mr.current?.stop();
  };

  const act = async (body: Record<string, unknown>) => {
    const j = await api<{ errors?: string[]; added?: Added[] }>("/api/admin/assistant", body);
    await load();
    if (!j.ok) say("Non riuscito, riprova", true);
    else if (body.action === "confirm") say(j.errors?.length ? "Fatto, ma controlla la lista" : "Fatto, è già sul sito", Boolean(j.errors?.length));
  };
  const empty = lines?.length === 0 && !busy;

  return (
    <div className="flex min-h-[calc(100dvh-15rem)] flex-col">
      <div className="flex flex-1 flex-col justify-end gap-2.5 pb-28">
        {lines === null && <div className="m-auto h-10 w-10 animate-spin rounded-full border-4 border-ink/10 border-t-red" />}
        {empty && (
          <div className="my-auto grid grid-cols-1 gap-2 py-6">
            <p className="font-display mb-2 text-[1.6rem]">Dimmi cosa cambiare, anche tante cose insieme.</p>
            {EX.map((e, i) => (
              <motion.button key={e} type="button" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...soft, delay: i * 0.05 }} onClick={() => setText(e)} className="rounded-[1.1rem] bg-white px-4 py-3 text-left font-semibold">{e}</motion.button>
            ))}
          </div>
        )}
        <AnimatePresence initial={false}>
          {(lines ?? []).map((l, i, all) => (
            <motion.div key={l.id} layout="position" initial={{ opacity: 0, y: 22, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }} exit={{ opacity: 0, scale: 0.8, filter: "blur(8px)", transition: { duration: 0.3 } }} transition={soft} className="grid grid-cols-1">
              {l.who === "me" ? (
                <div className="grid grid-cols-1 justify-items-end gap-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.photo && <img src={l.photo} alt="" className="max-h-56 max-w-[70%] rounded-[1.15rem] object-cover" />}
                  {l.text && <p className="max-w-[86%] whitespace-pre-line rounded-[1.15rem] rounded-br-[.3rem] bg-red px-4 py-2.5 text-white [overflow-wrap:anywhere]">{l.text}</p>}
                  <span className="flex items-center gap-1.5 text-[0.8rem] opacity-50">{l.voice && <Icon n="mic" className="h-3.5 w-3.5" />}{l.via === "telegram" ? "Telegram, " : ""}{ago(l.at)}</span>
                </div>
              ) : l.who === "ai" ? (
                <div className="grid grid-cols-1 justify-items-start gap-1.5">
                  <div className={`max-w-[92%] rounded-[1.15rem] rounded-bl-[.3rem] px-4 py-3 [overflow-wrap:anywhere] ${l.report ? "bg-amber/40" : "bg-white"}`} dangerouslySetInnerHTML={{ __html: safe(l.html) }} />
                  {i === all.length - 1 && !busy && l.options.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">{l.options.map((o) => <button key={o} type="button" onClick={() => void send(o)} className="min-h-11 rounded-[0.9rem] border-2 border-red/30 px-3.5 font-bold text-red">{o}</button>)}</div>
                  )}
                </div>
              ) : (
                <Plan l={l} act={act} />
              )}
            </motion.div>
          ))}
          {sent && (sent.text || sent.photo) && (
            <motion.div key="sent" initial={{ opacity: 0, y: 22, scale: 0.92 }} animate={{ opacity: 0.6, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0 } }} transition={soft} className="grid grid-cols-1 justify-items-end gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {sent.photo && <img src={sent.photo} alt="" className="max-h-56 max-w-[70%] rounded-[1.15rem] object-cover" />}
              {sent.text && <p className="max-w-[86%] whitespace-pre-line rounded-[1.15rem] rounded-br-[.3rem] bg-red px-4 py-2.5 text-white [overflow-wrap:anywhere]">{sent.text}</p>}
            </motion.div>
          )}
          {busy && (
            <motion.div key="busy" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="flex w-fit items-center gap-1.5 rounded-[1.15rem] rounded-bl-[.3rem] bg-white px-4 py-4">
              {[0, 1, 2].map((i) => <span key={i} className="hop h-2 w-2 rounded-full bg-red" style={{ animationDelay: `${i * 0.13}s` }} />)}
              {slow && <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="ml-1.5 font-semibold">Controllo punto per punto…</motion.span>}
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={end} className="scroll-mb-40" />
      </div>

      {/* pole pisania nad dolnym menu */}
      <div className="fixed inset-x-0 bottom-[calc(4.9rem+env(safe-area-inset-bottom))] z-20 mx-auto w-full max-w-[44rem] px-3">
        <motion.div layout className="rounded-[1.3rem] bg-white p-1.5 shadow-[0_14px_40px_-12px_rgb(33_9_11/0.4)]" transition={soft}>
          {pic && (
            <div className="relative m-1 w-fit">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pic.url} alt="" className="h-24 rounded-[0.9rem] object-cover" />
              <button type="button" aria-label="Togli la foto" onClick={() => setPic(null)} className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-ink text-white"><Icon n="x" className="h-3.5 w-3.5" /></button>
            </div>
          )}
          {rec ? (
            <div className="flex h-12 items-center gap-3 pl-2">
              <button type="button" onClick={cancelRec} aria-label="Butta via" className="grid h-10 w-10 place-items-center rounded-full bg-ink/[0.07]"><Icon n="trash" className="h-5 w-5" /></button>
              <span className="flex h-9 flex-1 items-center justify-center gap-[3px]" aria-label="Sto ascoltando">
                {Array.from({ length: 27 }, (_, i) => <span key={i} className="w-[3px] rounded-full bg-red transition-[height] duration-75" style={{ height: `${12 + Math.abs(Math.sin(i * 1.7 + level * 9)) * level * 88}%` }} />)}
              </span>
              <button type="button" onClick={() => void record()} aria-label="Invia il vocale" className="grid h-12 w-12 flex-none place-items-center rounded-[0.95rem] bg-red text-white"><Icon n="up" /></button>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-1">
              <label className="grid h-12 w-11 flex-none cursor-pointer place-items-center" aria-label="Aggiungi una foto">
                <Icon n="photo" />
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPic({ file: f, url: URL.createObjectURL(f) }); e.target.value = ""; }} />
              </label>
              <textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} placeholder={tg ? "Come su Telegram" : "Scrivi o parla"} aria-label="Messaggio per l’assistente" className="max-h-40 min-h-12 min-w-0 flex-1 resize-none bg-transparent py-3 text-[1.05rem] leading-normal !outline-none [field-sizing:content]" />
              {text.trim() || pic ? (
                <button type="submit" disabled={busy} aria-label="Invia" className="grid h-12 w-12 flex-none place-items-center rounded-[0.95rem] bg-red text-white disabled:opacity-40"><Icon n="up" /></button>
              ) : (
                <button type="button" disabled={busy} onClick={() => void record()} aria-label="Registra un vocale" className="grid h-12 w-12 flex-none place-items-center rounded-[0.95rem] bg-red text-white disabled:opacity-40"><Icon n="mic" /></button>
              )}
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}

const TAGS: Record<string, string> = { none: "Normale", new: "Novità", offer: "Offerta" };
const TOPIC: Record<string, string> = { new: "Piatti nuovi", offer: "Offerte", event: "Serate", hours: "Orari" };

function Plan({ l, act }: { l: Extract<Line, { who: "plan" }>; act: (b: Record<string, unknown>) => Promise<void> }) {
  const { api, secret, say } = useDesk();
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState("");
  const [vals, setVals] = useState<Record<string, Record<string, string>>>({});
  const [gone, setGone] = useState<string[]>([]);
  const [cats, setCats] = useState<{ id: string; title: string }[]>([]);
  const [photos, setPhotos] = useState<Record<number, string>>({});
  const open = l.status === "PENDING";
  const k = (x: PlanItem) => `${x.i}.${x.j}`;
  const items = l.items.filter((x) => !gone.includes(k(x)));
  const val = (x: PlanItem, f: PlanField) => vals[k(x)]?.[f.k] ?? f.value;
  const title = (x: PlanItem) => (x.kind === "new" ? val(x, x.fields[0] ?? ({ k: "", value: x.title } as PlanField)) || x.title : x.title);

  // kategorie potrzebne dopiero przy poprawianiu i do nazw w podglądzie
  useEffect(() => {
    if (!open || !l.items.some((x) => x.fields.some((f) => f.type === "cat"))) return;
    void api<{ categories: { id: string; title: string }[] }>("/api/admin/menu").then((j) => j.ok && setCats(j.categories));
  }, [open, l.items, api]);

  const show = (f: PlanField, v: string) => (f.type === "price" ? (v ? `€ ${v}` : "senza prezzo") : f.type === "tag" ? TAGS[v] : f.type === "topic" ? TOPIC[v] : f.type === "cat" ? (cats.find((c) => c.id === v)?.title ?? v) : v);
  const go = async (action: "confirm" | "cancel") => {
    setBusy(action);
    const edits: PlanEdit[] = l.items.flatMap((x): PlanEdit[] => (gone.includes(k(x)) ? [{ i: x.i, j: x.j, remove: true }] : vals[k(x)] ? [{ i: x.i, j: x.j, set: vals[k(x)] }] : []));
    await act(action === "confirm" ? (items.length ? { action, edits } : { action: "cancel" }) : { action });
    setBusy("");
    setEdit(false);
  };
  const photo = async (a: Added, file?: File) => {
    if (!file) return;
    setBusy(`p${a.id}`);
    try {
      const url = await uploadPhoto(file, secret);
      const j = await api("/api/admin/menu", { action: "patch_item", payload: { id: a.id, photo_url: url } });
      if (!j.ok) throw new Error();
      setPhotos((p) => ({ ...p, [a.id]: url }));
      say("Foto sul sito");
    } catch {
      say("Foto non caricata", true);
    }
    setBusy("");
  };

  const field = (x: PlanItem, f: PlanField) => {
    const v = val(x, f);
    const set = (n: string) => setVals((p) => ({ ...p, [k(x)]: { ...p[k(x)], [f.k]: n } }));
    const cls = `${inp} !bg-dough !py-2.5`;
    if (f.type === "area") return <textarea rows={Math.min(5, Math.max(2, Math.ceil(v.length / 22)))} className={`${cls} resize-none`} value={v} onChange={(e) => set(e.target.value)} />;
    if (f.type === "cat") return <select className={cls} value={v} onChange={(e) => set(e.target.value)}>{!cats.some((c) => c.id === v) && <option value={v}>{v || "Scegli"}</option>}{cats.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>;
    if (f.type === "tag" || f.type === "topic") return <select className={cls} value={v} onChange={(e) => set(e.target.value)}>{Object.entries(f.type === "tag" ? TAGS : TOPIC).map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>;
    return <input className={`${cls} ${f.type === "price" ? "font-bold tabular-nums" : ""}`} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "price" ? "decimal" : undefined} value={v} onChange={(e) => set(e.target.value)} />;
  };

  return (
    <div className={`rounded-[1.4rem] bg-white transition-opacity duration-300 ${open ? "" : "overflow-hidden"} ${l.status === "CANCELLED" ? "opacity-50" : ""}`}>
      <p className={`flex items-center gap-2 rounded-t-[1.4rem] px-4 py-3 font-bold ${open ? "bg-ink text-white" : l.status === "DONE" ? "bg-basil text-white" : "bg-ink/10"}`}>
        {open ? <span className="text-red [--eyes:#fff]"><Mark className="h-6 w-6" wink /></span> : <Icon n={l.status === "DONE" ? "check" : "x"} className="h-5 w-5" />}
        {open ? (items.length === 1 ? "Ho capito questo" : `Ho capito ${items.length} cose`) : l.status === "DONE" ? "Fatto" : "Annullato"}
      </p>
      <AnimatePresence initial={false}>
        {items.map((x) => {
          const changed = x.fields.filter((f) => f.old !== undefined && val(x, f) !== f.old);
          const pic = x.photo ?? (x.kind === "new" && x.fields.some((f) => f.k === "price") ? EMPTY_PLATE : null);
          return (
            <motion.div key={k(x)} exit={{ height: 0, opacity: 0, x: 60 }} transition={soft} className="overflow-hidden border-t border-ink/10 px-4 py-3 first-of-type:border-0">
              <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {pic && <img src={pic} alt="" className={`h-12 w-12 flex-none rounded-[0.7rem] object-contain ${x.photo ? "" : "opacity-40"}`} />}
                <div className="min-w-0 flex-1">
                  <p className="text-[1.08rem] font-bold leading-tight">
                    {x.kind === "new" && x.fields.some((f) => f.k === "price") && <span className="mr-1.5 rounded-[0.45rem] bg-basil px-1.5 text-[0.8rem] text-white">nuovo</span>}
                    {title(x)}
                  </p>
                  {x.sub && <p className="text-[0.98rem] opacity-70">{x.sub}</p>}
                  {x.warn && <p className="mt-0.5 font-bold text-red">{x.warn}</p>}
                  {!edit && (
                    <div className="mt-0.5 text-[0.98rem]">
                      {x.kind === "new"
                        ? x.fields.slice(1).filter((f) => val(x, f) && val(x, f) !== "none").map((f) => <span key={f.k} className="mr-2.5 inline-block">{f.type === "price" ? <b className="tabular-nums">{show(f, val(x, f))}</b> : show(f, val(x, f))}</span>)
                        : x.fields.some((f) => f.old !== undefined)
                          ? changed.map((f) => <span key={f.k} className="block">{f.type === "area" || f.k === "text" ? <b>{show(f, val(x, f))}</b> : <>{f.label}: <s className="opacity-50">{show(f, f.old!) || "vuoto"}</s> <b className="tabular-nums">{show(f, val(x, f)) || "vuoto"}</b></>}</span>)
                          : x.fields.filter((f) => val(x, f)).map((f) => <span key={f.k} className="block"><b>{show(f, val(x, f))}</b></span>)}
                    </div>
                  )}
                </div>
                {edit && <button type="button" aria-label={`Togli ${title(x)}`} onClick={() => setGone((g) => [...g, k(x)])} className="grid h-10 w-10 flex-none place-items-center rounded-full bg-ink/[0.07]"><Icon n="x" className="h-4 w-4" /></button>}
              </div>
              <AnimatePresence initial={false}>
                {edit && x.fields.length > 0 && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={soft} className="overflow-hidden">
                    <div className="grid grid-cols-1 gap-2 pt-2.5">
                      {x.fields.map((f) => (
                        <label key={f.k} className="grid grid-cols-[5.6rem_1fr] items-center gap-2">
                          <span className="text-[0.93rem] font-bold opacity-60">{f.label}</span>
                          {field(x, f)}
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {l.errors.map((e) => <p key={e} className="border-t border-ink/10 px-4 py-2.5 font-bold text-red">{plain(e).startsWith("err") ? e : `Errore: ${e}`}</p>)}
      {open && (
        <div className="sticky bottom-[calc(9.4rem+env(safe-area-inset-bottom))] z-10 grid grid-cols-2 gap-2 rounded-b-[1.4rem] border-t border-ink/10 bg-white p-3">
          <button type="button" disabled={Boolean(busy)} onClick={() => setEdit(!edit)} className="min-h-12 rounded-[1rem] bg-ink/[0.07] font-bold">{edit ? "Chiudi" : "Modifica"}</button>
          <button type="button" disabled={Boolean(busy)} onClick={() => void go("cancel")} className="min-h-12 rounded-[1rem] bg-ink/[0.07] font-bold">Annulla</button>
          <button type="button" disabled={Boolean(busy)} onClick={() => void go("confirm")} className="btn col-span-2">{busy === "confirm" ? "Un attimo…" : "Conferma"}</button>
        </div>
      )}
      {l.status === "DONE" && l.added.length > 0 && (
        <div className="border-t border-ink/10 bg-amber/25 px-4 py-3">
          <p className="font-bold">Hai una foto vera? Altrimenti resta questa.</p>
          <div className="mt-2 grid grid-cols-1 gap-2">
            {l.added.map((a) => {
              const p = photos[a.id] ?? dishPhoto({ name: a.name, photo: a.photo ?? undefined } as MenuItem, a.cat)?.small ?? EMPTY_PLATE;
              return (
                <div key={a.id} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <motion.img key={p} src={p} alt="" initial={{ scale: 0.4, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 240, damping: 17 }} className={`h-16 w-16 flex-none ${photos[a.id] ? "rounded-[0.9rem] object-cover" : "object-contain"}`} />
                  <span className="min-w-0 flex-1 truncate font-bold">{a.name}</span>
                  <label className="flex min-h-11 flex-none cursor-pointer items-center gap-2 rounded-[0.9rem] bg-ink px-3.5 font-bold text-white">
                    <Icon n="photo" className="h-5 w-5" /> {busy === `p${a.id}` ? "…" : "Foto"}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void photo(a, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
