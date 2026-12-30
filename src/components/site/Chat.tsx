"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import type { ButtonAction, TextKey } from "@/content/model";
import { useSite } from "@/lib/MenuProvider";
import { PREVIEW } from "@/lib/supabaseConfig";
import { showDish } from "./Banner";
import { Next, useAct } from "./bits";
import CodeBox from "./CodeBox";

/**
 * ROZMOWA Z ASYSTENTEM. Okno wyrasta z przycisku albo z dymka, którego dotknięto; zdanie z dymka
 * samo przesuwa się na początek rozmowy. Historia jest na serwerze, telefon zna tylko jej klucz.
 */
export type Spot = { x: number; y: number; w: number; h: number; r: number };
type Dish = { id: string; cat: string; name: string; price: string; photo: string | null };
type Line = { id: string; who: "me" | "ai" | "staff"; text: string; dishes?: Dish[]; acts?: string[]; fresh?: boolean };
type Row = { id: number; role: "user" | "assistant" | "owner"; body: string };

const KEY = "spabi-chat";
const ACT: Record<string, TextKey> = { menu: "cta.menu", call: "cta.call", where: "cta.go", contact: "cta.write", hours: "hours.title" };
const who = (r: Row["role"]) => (r === "user" ? "me" : r === "owner" ? "staff" : "ai") as Line["who"];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Chat({ at, here, home, tips, setTips, close, ping }: {
  at: { tip?: string; from: Spot } | null;
  here: string;
  home: RefObject<HTMLButtonElement | null>;
  tips: boolean;
  setTips: (on: boolean) => void;
  close: () => void;
  ping: () => void;
}) {
  const { tx, locale } = useSite();
  const act = useAct();
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [wait, setWait] = useState(false);
  const [gate, setGate] = useState<null | "mail" | "code">(null);
  const [email, setEmail] = useState("");
  const [demo, setDemo] = useState("");
  const [err, setErr] = useState("");
  const [human, setHuman] = useState(false);
  const token = useRef("");
  const seen = useRef(0);
  const [used, setUsed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const skin = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const leaving = useRef(false);
  const open = Boolean(at);

  const headers = () => ({ "content-type": "application/json", ...(token.current ? { "x-chat": token.current } : {}) });
  const keep = (t?: string) => {
    if (!t) return;
    token.current = t;
    try {
      localStorage.setItem(KEY, t);
    } catch {}
  };

  /** Dociąga to, czego telefon jeszcze nie ma: starą historię albo odpowiedź człowieka z lokalu. */
  const pull = useCallback(async (all = false) => {
    if (!token.current || PREVIEW) return;
    const r = await fetch(`/api/chat${!all && seen.current ? `?after=${seen.current}` : ""}`, { headers: { "x-chat": token.current } }).catch(() => null);
    if (!r) return;
    if (r.status === 404) {
      // rozmowa skasowana w panelu
      token.current = "";
      try {
        localStorage.removeItem(KEY);
      } catch {}
      return;
    }
    const j = (await r.json().catch(() => null)) as { ok: boolean; lines: Row[]; human: boolean; gate: boolean } | null;
    if (!j?.ok) return;
    setHuman(j.human);
    if (all) setGate((g) => (j.gate ? (g ?? "mail") : null));
    if (!j.lines.length) return;
    seen.current = Math.max(seen.current, ...j.lines.map((l) => l.id));
    const got = j.lines.map((l): Line => ({ id: `s${l.id}`, who: who(l.role), text: l.body }));
    if (all) return setLines(got);
    const staff = got.filter((l) => l.who === "staff");
    if (staff.length) setLines((p) => [...p, ...staff.filter((s) => !p.some((x) => x.id === s.id)).map((s) => ({ ...s, fresh: true }))]);
    return staff.length;
  }, []);

  useEffect(() => {
    try {
      token.current = localStorage.getItem(KEY) ?? "";
    } catch {}
    void pull(true);
  }, [pull]);

  // odpowiedź z lokalu może przyjść w każdej chwili: częściej, gdy okno jest otwarte
  useEffect(() => {
    if (!open && !human) return;
    const t = setInterval(async () => {
      if (document.hidden) return;
      const n = await pull();
      if (n && !open) ping();
    }, open ? 3500 : 12_000);
    return () => clearInterval(t);
  }, [open, human, pull, ping]);

  // dymek → pierwsze zdanie rozmowy; zapisuje się dopiero, gdy ktoś na nie odpowie
  const said = at?.tip && !used && lines.at(-1)?.text !== at.tip ? at.tip : "";
  const all: Line[] = said ? [...lines, { id: "tip", who: "ai", text: said }] : lines;

  const down = useCallback((smooth = true) => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !calm() ? "smooth" : "auto" });
  }, []);
  useEffect(() => {
    if (open) requestAnimationFrame(() => down());
  }, [lines, wait, gate, open, down]);

  /** Obrys okna skurczony do kształtu przycisku albo dymka. */
  const small = useCallback((s: Spot) => {
    const p = box.current!;
    const b = { left: p.offsetLeft, top: p.offsetTop, w: p.offsetWidth, h: p.offsetHeight };
    const cut = [s.y - b.top, b.left + b.w - s.x - s.w, b.top + b.h - s.y - s.h, s.x - b.left].map((n) => `${n.toFixed(1)}px`).join(" ");
    return `inset(${cut} round ${s.r}px)`;
  }, []);

  useLayoutEffect(() => {
    const p = box.current;
    if (!at || !p) return;
    leaving.current = false;
    const phone = window.innerWidth < 700;
    if (phone) window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: true } }));
    // klawiatura telefonu zabiera pół ekranu: okno kurczy się do tego, co naprawdę widać
    const vv = window.visualViewport;
    const fit = () => {
      if (!vv || !phone) return;
      const typing = vv.height < window.innerHeight - 140;
      const h = typing ? vv.height - 12 : Math.min(vv.height - 90, Math.max(430, vv.height * 0.66));
      p.style.top = `${vv.offsetTop + vv.height - h - 6}px`;
      p.style.height = `${h}px`;
      down(false);
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    if (!calm()) {
      p.animate([{ clipPath: small(at.from) }, { clipPath: "inset(0px 0px 0px 0px round 26px)" }], { duration: 560, easing: "cubic-bezier(.2,.95,.25,1)" });
      if (!at.tip) skin.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-out", fill: "both" });
      const first = at.tip && [...p.querySelectorAll<HTMLElement>("[data-line]")].at(-1);
      if (first) {
        // zdanie jedzie z dymka na swoje miejsce w rozmowie
        const r = first.getBoundingClientRect();
        first.animate([{ transform: `translate(${at.from.x - r.left}px, ${at.from.y - r.top}px)` }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.2,1.05,.3,1)" });
      }
    }
    if (!phone) setTimeout(() => field.current?.focus({ preventScroll: true }), 420);
    return () => {
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      if (phone) window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: false } }));
    };
  }, [at, small, down]);

  const leave = useCallback((then?: () => void) => {
    const p = box.current;
    if (leaving.current) return;
    leaving.current = true;
    const end = () => {
      setUsed(false);
      close();
      home.current?.focus({ preventScroll: true });
      then?.();
    };
    if (!p || calm()) return end();
    // przycisk jest teraz schowany pod ekranem, więc celujemy w miejsce, na które zaraz wróci
    const s: Spot = { x: Math.min(window.innerWidth, 78 * 16 + (window.innerWidth - 78 * 16) / 2) - 12 - (window.innerWidth >= 768 ? 24 : 0) - 56, y: window.innerHeight - 12 - 56, w: 56, h: 56, r: 17.6 };
    skin.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "both" });
    p.previousElementSibling?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "both" });
    p.animate([{ clipPath: "inset(0px 0px 0px 0px round 26px)" }, { clipPath: small(s) }], { duration: 360, easing: "cubic-bezier(.5,0,.15,1)", fill: "both" }).onfinish = end;
  }, [close, home, small]);

  /** Na telefonie okno można zsunąć palcem w dół za nagłówek. */
  const grab = useRef<{ y: number; t: number } | null>(null);
  const slip = (e: React.PointerEvent) => {
    const p = box.current, g = grab.current;
    if (!p || !g) return;
    const d = Math.max(0, e.clientY - g.y);
    p.style.transform = d > 4 ? `translate3d(0, ${d}px, 0)` : "";
  };
  const drop = (e: React.PointerEvent) => {
    const p = box.current, g = grab.current;
    grab.current = null;
    if (!p || !g) return;
    const d = Math.max(0, e.clientY - g.y), fast = d / Math.max(1, e.timeStamp - g.t) > 0.55 && d > 30;
    p.style.transform = "";
    if (d > 110 || fast) return leave();
    if (d > 4 && !calm()) p.animate([{ transform: `translate3d(0, ${d}px, 0)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
  };

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && leave();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, leave]);

  const send = async (raw: string) => {
    const t = raw.trim();
    if (!t || wait || gate) return;
    setText("");
    setErr("");
    if (field.current) field.current.style.height = "";
    setUsed(true);
    setLines((p) => [...p, ...(said ? [{ id: `t${Date.now()}`, who: "ai" as const, text: said }] : []), { id: `m${Date.now()}`, who: "me", text: t, fresh: true }]);
    if (PREVIEW) return setLines((p) => [...p, { id: `p${Date.now()}`, who: "ai", text: tx("chat.err"), acts: ["call"] }]);
    setWait(true);
    const r = await fetch("/api/chat", { method: "POST", headers: headers(), body: JSON.stringify({ text: t, lang: locale, section: here, tip: said || undefined }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok: boolean; token?: string; text?: string; dishes?: Dish[]; acts?: string[]; gate?: boolean; human?: boolean; error?: string } | null;
    setWait(false);
    keep(j?.token);
    if (j?.ok) {
      setHuman(Boolean(j.human));
      if (j.text) setLines((p) => [...p, { id: `a${Date.now()}`, who: "ai", text: j.text!, dishes: j.dishes, acts: j.acts, fresh: true }]);
      if (j.gate) setTimeout(() => setGate("mail"), 900);
      return;
    }
    if (j?.gate) return setGate("mail");
    setErr(tx(j?.error === "limit" ? "chat.limit" : "chat.err"));
  };

  const mail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const r = await fetch("/api/chat/email", { method: "POST", headers: headers(), body: JSON.stringify({ email, lang: locale }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok: boolean; demo?: string; error?: string } | null;
    if (!j?.ok && j?.error !== "wait") return setErr(tx(j?.error === "bad-email" ? "chat.mailBad" : "chat.err"));
    if (j.demo) setDemo(j.demo);
    setGate("code");
  };
  const check = async (code: string) => {
    const r = await fetch("/api/chat/verify", { method: "POST", headers: headers(), body: JSON.stringify({ email, code }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok: boolean; token?: string; back?: boolean } | null;
    if (!j?.ok) return false;
    keep(j.token);
    setGate(null);
    setDemo("");
    await pull(true);
    setLines((p) => [...p, { id: `b${Date.now()}`, who: "ai", text: tx(j.back ? "chat.back" : "chat.done"), fresh: true }]);
    return true;
  };

  if (!at) return null;
  const chips = !gate && !wait && !all.some((l) => l.who === "me");

  return createPortal(
    <div data-chat="" role="dialog" aria-label={tx("chat.title")} className="fixed inset-0 z-[52] max-md:bg-night/0 md:pointer-events-none">
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => leave()} className="chat-dim absolute inset-0 cursor-default bg-night/30 md:hidden" />
      <div ref={box} className="dough pointer-events-auto absolute inset-x-2 bottom-1.5 h-[66svh] flex flex-col overflow-hidden rounded-[26px] text-ink shadow-[0_30px_80px_-20px_rgb(20_4_6/0.6)] md:inset-x-auto md:bottom-3 md:right-[max(2.25rem,calc((100vw-78rem)/2+2.25rem))] md:top-auto md:h-[min(36rem,calc(100svh-6rem))] md:w-[24rem]">
        <header
          className="relative flex flex-none touch-none items-center gap-3 bg-ink pb-2.5 pl-4 pr-2.5 pt-3.5 text-white md:touch-auto md:pt-2.5"
          onPointerDown={(e) => { if (e.pointerType !== "mouse" && !(e.target as Element).closest("button")) { grab.current = { y: e.clientY, t: e.timeStamp }; e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={slip}
          onPointerUp={drop}
          onPointerCancel={drop}
        >
          <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30 md:hidden" />
          <span className="grid h-11 w-11 flex-none place-items-center rounded-[0.85rem] bg-red [--eyes:var(--color-ink)]"><Mark className="h-7 w-7" wink={wait} /></span>
          <span className="min-w-0 flex-1">
            <span className="font-display block truncate text-[1.25rem]">{human ? tx("chat.staff") : tx("chat.title")}</span>
            <button type="button" role="switch" aria-checked={tips} onClick={() => setTips(!tips)} className="flex min-h-8 items-center gap-2 text-left text-[0.86rem] font-semibold opacity-90">
              <span className={`relative h-[1.15rem] w-8 flex-none rounded-full transition-colors duration-300 ${tips ? "bg-red" : "bg-white/25"}`}>
                <span className="absolute left-[2px] top-[2px] h-[0.9rem] w-[0.9rem] rounded-full bg-white" style={{ transform: tips ? "translateX(.85rem)" : "none", transition: "transform .3s var(--ease-chomp)" }} />
              </span>
              <span className="truncate">{tx("chat.tips")}</span>
            </button>
          </span>
          <button type="button" onClick={() => leave()} aria-label={tx("chat.close")} className="grid h-12 w-12 flex-none place-items-center rounded-[0.9rem]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
          </button>
        </header>

        <div ref={list} data-lenis-prevent="" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3 pt-4">
          <div className="flex min-h-full flex-col justify-end gap-2">
            {all.length === 0 && <Bubble line={{ id: "hello", who: "ai", text: tx("chat.hello") }} />}
            {all.map((l) => (
              <div key={l.id} className="contents">
                <Bubble line={l} />
                {l.dishes && l.dishes.length > 0 && (
                  <ul className="mr-6 overflow-hidden rounded-[1.1rem] bg-white">
                    {l.dishes.map((d, i) => (
                      <motion.li key={d.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.09, duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="border-t border-ink/10 first:border-0">
                        <button type="button" onClick={() => leave(() => showDish(d.id))} className="group flex min-h-[3.7rem] w-full items-center gap-3 py-1.5 pl-2 pr-3.5 text-left">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {d.photo ? <img src={d.photo} alt="" width={48} height={48} className="h-12 w-12 flex-none object-contain transition-transform duration-500 group-hover:rotate-45" /> : <span className="w-1.5" />}
                          <span className="min-w-0 flex-1 font-display text-[1.08rem]">{d.name}</span>
                          <span className="flex-none font-bold tabular-nums">{d.price}</span>
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                )}
                {l.acts && l.acts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {l.acts.filter((a) => ACT[a]).map((a) => (
                      <button key={a} type="button" onClick={() => leave(() => act(a as ButtonAction))} className="flex min-h-11 items-center gap-2 rounded-[0.9rem] bg-red px-4 font-bold text-white">{tx(ACT[a])} <Next className="!h-3 !w-3.5" /></button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {wait && (
              <div className="flex w-fit gap-1.5 rounded-[1.15rem] rounded-bl-[.3rem] bg-white px-4 py-4" aria-hidden="true">
                {[0, 1, 2].map((i) => <span key={i} className="hop h-2 w-2 rounded-full bg-red" style={{ animationDelay: `${i * 0.13}s` }} />)}
              </div>
            )}
            {chips && (
              <div className="mt-1 flex flex-col items-end gap-1.5">
                {(["chat.q1", "chat.q2", "chat.q3"] as const).map((k, i) => (
                  <motion.button key={k} type="button" onClick={() => send(tx(k))} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="min-h-11 rounded-[1.1rem] rounded-br-[.3rem] border-2 border-red/30 px-4 py-2 text-right font-semibold text-red">{tx(k)}</motion.button>
                ))}
              </div>
            )}
            {gate && (
              <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mt-1 rounded-[1.25rem] bg-white p-4">
                {gate === "mail" ? (
                  <form onSubmit={mail}>
                    <p className="text-[1.05rem] font-bold leading-snug">{tx("chat.gate")}</p>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" enterKeyHint="go" placeholder={tx("chat.mail")} aria-label={tx("chat.mail")} className="field mt-2" />
                    <button type="submit" className="btn bitten mt-3.5 w-full">{tx("chat.send")} <Next /></button>
                  </form>
                ) : (
                  <CodeBox email={email} demo={demo} check={check} again={() => { setGate("mail"); setDemo(""); }} />
                )}
              </motion.div>
            )}
            {err && <p role="alert" className="rounded-[1rem] bg-pink px-4 py-3 font-semibold">{err}</p>}
          </div>
        </div>

        {!gate && (
          <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="flex-none border-t border-ink/10 px-3 pb-2.5 pt-2.5">
            <div className="flex items-end gap-2 rounded-[1.15rem] bg-white p-1.5 pl-4 ring-2 ring-transparent transition-shadow duration-300 focus-within:ring-red/40">
              <textarea
                ref={field}
                rows={1}
                value={text}
                maxLength={500}
                enterKeyHint="send"
                placeholder={tx("chat.ph")}
                aria-label={tx("chat.ph")}
                onChange={(e) => {
                  setText(e.target.value);
                  e.target.style.height = "";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  void send(text);
                }}
                className="max-h-[7.5rem] min-h-11 min-w-0 flex-1 resize-none bg-transparent py-[0.6rem] text-[1.0625rem] leading-[1.4] !outline-none placeholder:text-ink/50"
              />
              <button type="submit" aria-label={tx("chat.send")} disabled={!text.trim() || wait} className="grid h-11 w-11 flex-none place-items-center rounded-[0.85rem] bg-red text-white transition-[opacity,scale] duration-300 disabled:scale-90 disabled:opacity-35">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" /></svg>
              </button>
            </div>
            <p className="px-1 pt-1.5 text-center text-[0.78rem] leading-tight opacity-60">{tx("chat.note")}</p>
          </form>
        )}
        <div ref={skin} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink opacity-0" />
      </div>
    </div>,
    document.body
  );
}

/** Wiadomość. Świeża odpowiedź odsłania się słowo po słowie, w tempie, w jakim się ją czyta. */
function Bubble({ line }: { line: Line }) {
  const me = line.who === "me";
  const words = line.fresh && !me ? line.text.split(/(\s+)/) : null;
  return (
    <div data-line="" className={`w-fit max-w-[86%] whitespace-pre-line px-4 py-2.5 text-[1.04rem] leading-[1.42] [overflow-wrap:anywhere] ${me ? "self-end rounded-[1.15rem] rounded-br-[.3rem] bg-red text-white" : `rounded-[1.15rem] rounded-bl-[.3rem] ${line.who === "staff" ? "bg-basil text-white" : "bg-white"}`} ${line.fresh && me ? "pop" : ""}`}>
      {words ? words.map((w, i) => (w.trim() ? <span key={i} className="word" style={{ animationDelay: `${Math.min(i * 16, 1100)}ms` }}>{w}</span> : w)) : line.text}
    </div>
  );
}

/** Znak asystenta: dymek z kęsem w rogu i dwojgiem oczu, które mrugają. */
export function Mark({ wink, className = "h-8 w-8" }: { wink?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path fill="currentColor" d="M8.5 4h9.2a4.2 4.2 0 0 0 3.9 5.2 4 4 0 0 0 6.4 3.4V19a6 6 0 0 1-6 6h-6.6L9 29.6V25h-.5a6 6 0 0 1-6-6v-9a6 6 0 0 1 6-6z" />
      <g fill="var(--eyes, var(--color-red))" className={wink ? "wink wink-now" : "wink"}>
        <circle cx="10.6" cy="15.6" r="2.3" />
        <circle cx="19" cy="15.6" r="2.3" />
      </g>
    </svg>
  );
}
