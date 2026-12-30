"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TextKey } from "@/content/model";
import { useHere } from "@/lib/here";
import { hit } from "@/lib/hit";
import { useSite } from "@/lib/MenuProvider";
import { Next, useAct } from "./bits";
import Chat, { Mark, type Spot } from "./Chat";
import { useStage } from "./Stage";

/**
 * DÓŁ EKRANU, pod kciukiem: jeden przycisk, który zmienia się razem z sekcją, i asystent w rogu.
 * Asystent odzywa się sam, gdy ktoś zatrzyma się na dłużej: dymek wyrasta z przycisku czatu,
 * a dotknięty przechodzi w rozmowę, która zaczyna się od tego samego zdania.
 */

type Cta = { key: TextKey; act: string; href?: "tel" | "maps"; bg: string; ink: string };
const RED = { bg: "var(--color-red)", ink: "#fff" };
const PINK = { bg: "var(--color-pink)", ink: "var(--color-ink)" };
const CTA: Record<string, Cta | undefined> = {
  benvenuti: { key: "cta.menu", act: "menu", bg: "#fff", ink: "var(--color-red)" },
  menu: { key: "cta.call", act: "call", href: "tel", ...RED },
  fame: { key: "cta.table", act: "call", href: "tel", ...PINK },
  contatti: { key: "cta.call", act: "call", href: "tel", bg: "var(--color-ink)", ink: "#fff" },
  dove: { key: "cta.go", act: "where", href: "maps", ...PINK },
  novita: { key: "cta.menu", act: "menu", bg: "#fff", ink: "var(--color-ink)" },
};
/** Kolejne podpowiedzi w tej samej sekcji: po ilu sekundach i jakie. */
const TIPS: Record<string, [number, TextKey][]> = {
  benvenuti: [[16, "chat.n.story"]],
  menu: [[14, "chat.n.menu"], [70, "chat.n.menu2"]],
  fame: [[20, "chat.n.fame"]],
  contatti: [[15, "chat.n.contatti"]],
  dove: [[14, "chat.n.dove"]],
};
const GAP = 40_000;
const STAY = 13_000;
const OFF = "spabi-tips";

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

export default function Corner() {
  const { tx, show, tel, mapsUrl } = useSite();
  const { ready, go } = useStage();
  const act = useAct();
  const here = useHere();
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState<null | { tip?: string; from: Spot }>(null);
  const [tip, setTip] = useState<TextKey | null>(null);
  const [asking, setAsking] = useState(false);
  const [tips, setTips] = useState(true);
  const [ping, setPing] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const told = useRef(new Set<string>());
  const last = useRef(-GAP);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setTips(read(OFF) !== "off"), []);

  // otwarty panel, okno albo pisanie w formularzu: dolny pasek schodzi z drogi
  useEffect(() => {
    const typing = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (t.matches?.("input:not([type=range]), textarea, select") && !t.closest("[data-chat]")) setBusy(e.type === "focusin");
    };
    const lock = (e: Event) => setBusy(Boolean((e as CustomEvent).detail?.lock));
    const jump = (e: Event) => go(String((e as CustomEvent).detail));
    document.addEventListener("focusin", typing);
    document.addEventListener("focusout", typing);
    window.addEventListener("spabi-scroll-lock", lock);
    window.addEventListener("spabi-go", jump);
    return () => {
      document.removeEventListener("focusin", typing);
      document.removeEventListener("focusout", typing);
      window.removeEventListener("spabi-scroll-lock", lock);
      window.removeEventListener("spabi-go", jump);
    };
  }, [go]);

  // które sekcje ludzie naprawdę oglądają (statystyki w panelu)
  const views = useRef(new Set<string>());
  useEffect(() => {
    const w = window.innerWidth;
    hit("view", `lang:${document.documentElement.lang}`, `dev:${w < 700 ? "phone" : w < 1100 ? "tablet" : "desk"}`);
  }, []);
  useEffect(() => {
    if (here === "top" || views.current.has(here)) return;
    const t = setTimeout(() => {
      views.current.add(here);
      hit(`sec:${here}`);
    }, 1500);
    return () => clearTimeout(t);
  }, [here]);

  const talk = show("chat");
  const wants = talk && show("tips") && tips && ready && !chat && !busy;

  // podpowiedź po chwili w jednym miejscu, każda najwyżej raz na wizytę
  useEffect(() => {
    if (!wants) return;
    const timers = (TIPS[here] ?? []).filter(([, k]) => !told.current.has(k)).map(([s, k]) =>
      setTimeout(() => {
        if (document.hidden) return;
        told.current.add(k);
        last.current = performance.now();
        setAsking(false);
        setTip(k);
        hit("chat:tip");
      }, Math.max(s * 1000, last.current + GAP - performance.now()))
    );
    return () => timers.forEach(clearTimeout);
  }, [here, wants]);

  // dymek znika sam, chyba że ktoś właśnie wybiera „tylko ten / więcej nie"
  useEffect(() => {
    if (!tip || asking) return;
    const t = setTimeout(() => setTip(null), STAY);
    return () => clearTimeout(t);
  }, [tip, asking]);

  const setTipsOn = useCallback((on: boolean) => {
    setTips(on);
    if (!on) hit("chat:tipoff");
    try {
      localStorage.setItem(OFF, on ? "on" : "off");
    } catch {}
  }, []);

  const spot = (el: Element | null): Spot => {
    const r = el?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(el!).borderTopLeftRadius) || 16 } : { x: innerWidth - 72, y: innerHeight - 72, w: 56, h: 56, r: 17 };
  };
  const open = useCallback((withTip?: string) => {
    setChat({ tip: withTip, from: spot(withTip ? bubble.current : btn.current) });
    setTip(null);
    setAsking(false);
    setPing(false);
    if (withTip) hit("chat:tipopen");
  }, []);

  // e-mail z odpowiedzią lokalu prowadzi prosto do rozmowy
  useEffect(() => {
    if (!ready || !new URLSearchParams(location.search).has("chat")) return;
    history.replaceState(null, "", location.pathname);
    const t = setTimeout(() => open(), 900);
    return () => clearTimeout(t);
  }, [ready, open]);

  const cta = show("cta") ? CTA[here] : undefined;
  const off = !ready || here === "top" || here === "fondo" || busy || Boolean(chat);
  const skin = "pointer-events-auto flex h-14 items-center justify-center font-bold shadow-[0_10px_28px_-8px_rgb(20_4_6/0.55)]";

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]" inert={off || undefined}>
        <div className="mx-auto flex max-w-[78rem] items-end justify-end gap-2.5 md:px-6" style={{ transform: off ? "translateY(170%)" : "none", transition: `transform ${off ? ".32s cubic-bezier(.5,0,.8,.4)" : ".6s cubic-bezier(.16,1,.3,1)"}` }}>
          {cta && (
            <a
              href={cta.href === "tel" ? tel : cta.href === "maps" ? mapsUrl : "#menu"}
              target={cta.href === "maps" ? "_blank" : undefined}
              rel={cta.href === "maps" ? "noopener noreferrer" : undefined}
              onClick={(e) => {
                hit(`cta:${cta.act}`);
                if (cta.href) return;
                e.preventDefault();
                act(cta.act, e.currentTarget);
              }}
              className={`${skin} btn min-w-0 flex-1 overflow-hidden rounded-[1.1rem] !px-3 text-[clamp(.93rem,4.5vw,1.08rem)] transition-[background-color,color] duration-500 sm:max-w-[21rem]`}
              style={{ "--btn": cta.bg, "--btn-ink": cta.ink } as React.CSSProperties}
            >
              {/* napis przewija się jak tablica z kursami, gdy zmienia się sekcja */}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={cta.key + cta.act} initial={{ y: 34, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -34, opacity: 0 }} transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }} className="flex items-center gap-2.5 whitespace-nowrap">
                  {tx(cta.key)} <Next />
                </motion.span>
              </AnimatePresence>
            </a>
          )}
          {talk && (
            <div className="relative flex-none">
              <AnimatePresence>
                {tip && (
                  <motion.div
                    key={tip}
                    ref={bubble}
                    role="status"
                    initial={{ scale: 0.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1, transition: { type: "spring", stiffness: 260, damping: 19 } }}
                    exit={{ scale: 0.1, opacity: 0, transition: { duration: 0.22, ease: [0.5, 0, 0.8, 0.4] } }}
                    style={{ transformOrigin: "calc(100% - 1.75rem) calc(100% + 1.4rem)" }}
                    className="pointer-events-auto absolute bottom-[calc(100%+.8rem)] right-0 w-[min(17.5rem,calc(100vw-1.5rem))] rounded-[1.25rem] rounded-br-[.35rem] bg-white text-ink shadow-[0_14px_34px_-10px_rgb(20_4_6/0.5)]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {asking ? (
                        <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} className="grid gap-1.5 p-2">
                          <button type="button" onClick={() => setTip(null)} className="min-h-11 rounded-[0.85rem] bg-ink/[0.07] px-3 font-bold">{tx("chat.hide1")}</button>
                          <button type="button" onClick={() => { setTip(null); setTipsOn(false); }} className="min-h-11 rounded-[0.85rem] bg-ink px-3 font-bold text-white">{tx("chat.hideAll")}</button>
                        </motion.div>
                      ) : (
                        <motion.div key="say" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} className="flex items-start">
                          <button type="button" onClick={() => open(tx(tip))} className="min-w-0 flex-1 py-3.5 pl-4 text-left text-[1.02rem] font-semibold leading-snug">{tx(tip)}</button>
                          <button type="button" aria-label={tx("nav.close")} onClick={() => setAsking(true)} className="grid h-11 w-11 flex-none place-items-center opacity-60">
                            <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
              <button ref={btn} type="button" aria-label={tx("chat.title")} aria-haspopup="dialog" onClick={() => open(tip ? tx(tip) : undefined)} className={`${skin} relative w-14 rounded-[1.1rem] bg-ink text-white`}>
                <Mark wink={Boolean(tip)} />
                {ping && <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-red ring-2 ring-white" />}
              </button>
            </div>
          )}
        </div>
      </div>
      {talk && <Chat at={chat} here={here} home={btn} tips={tips} setTips={setTipsOn} close={() => setChat(null)} ping={() => setPing(true)} />}
    </>
  );
}
