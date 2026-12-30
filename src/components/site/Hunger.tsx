"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSite } from "@/lib/MenuProvider";
import { useReservation } from "@/lib/ReservationProvider";
import { firstPrice } from "@/lib/dietary";
import { dishPhoto } from "@/lib/dishPhotos";
import { plan, type Line, type Who } from "@/lib/hunger";
import { ingredientsText } from "@/lib/ingredients";
import { itemName } from "@/lib/menuItems";
import { euroPrice, hasAmount } from "@/lib/currency";
import { Next, Pull, useAct } from "./bits";
import PizzaBites from "./PizzaBites";

/** POMOCNIK: przesuwasz głód, pizza znika kęs po kęsie, a z drukarki wychodzi gotowa comanda. */

const BITES = [1, 3, 5, 6, 8];
const THUMB = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-2 -2 23 20'><path fill='#d5121e' d='M0 0h4.6l5 8-5 8H0l5-8zM9 0h4.6l5 8-5 8H9l5-8z'/></svg>")}")`;
const eur = (n: number) => `€ ${n.toFixed(2).replace(".", ",")}`;

export default function Hunger() {
  const { tx, img, menu, locale, info, orderingEnabled, show } = useSite();
  const { add, openReserve } = useReservation();
  const act = useAct();
  const [lvl, setLvl] = useState(2);
  const [who, setWho] = useState<Who>("solo");
  const [noMeat, setNoMeat] = useState(false);
  const [noMilk, setNoMilk] = useState(false);
  const [seed, setSeed] = useState(3);

  useEffect(() => {
    // każdy gość dostaje inny pierwszy pomysł
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeed(1 + Math.floor(Math.random() * 90));
  }, []);

  /**
   * AUTOMAT: dopóki nikt niczego nie dotknie, głód sam rośnie, pizza znika kęs po kęsie, a na końcu
   * przenika w następną i wszystko zaczyna się od nowa. Pierwsze przesunięcie albo wybór wyłącza automat.
   */
  const [auto, setAuto] = useState(true);
  const [near, setNear] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  /** Płynna pozycja uchwytu 0–4. Poziom zmienia się dopiero po przekroczeniu połowy drogi. */
  const [pos, setPos] = useState(2);
  const at = useRef(2);
  const raf = useRef(0);
  const slide = useCallback((to: number, ms: number) => {
    cancelAnimationFrame(raf.current);
    const from = at.current, t0 = performance.now();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = (now: number) => {
      const t = still ? 1 : Math.min(1, (now - t0) / ms);
      at.current = from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
      setPos(at.current);
      if (t < 1) raf.current = requestAnimationFrame(f);
    };
    raf.current = requestAnimationFrame(f);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto || !near || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => {
      const next = lvl === 4 ? 0 : lvl + 1;
      if (next === 0) setSeed((s) => s + 1);
      setLvl(next);
      slide(next, next === 0 ? 1100 : 850);
    }, lvl === 4 ? 2600 : 2300);
    return () => clearTimeout(id);
  }, [auto, near, lvl, slide]);
  const mine = () => setAuto(false);
  /** Uchwyt po puszczeniu miękko dojeżdża do najbliższego poziomu. */
  const settle = () => slide(Math.round(at.current), 260);
  const step = (d: number) => {
    const v = Math.min(4, Math.max(0, lvl + d));
    mine();
    setLvl(v);
    slide(v, 380);
  };

  const p = useMemo(() => plan(menu, lvl + 1, who, { noMeat, noMilk }, seed), [menu, lvl, who, noMeat, noMilk, seed]);
  // paragon ma zawsze długość najdłuższego z pięciu, więc automat nie przesuwa strony pod palcem
  const longest = useMemo(() => Math.max(...[1, 2, 3, 4, 5].map((l) => plan(menu, l, who, { noMeat, noMilk }, seed).lines.length)), [menu, who, noMeat, noMilk, seed]);
  const [tall, setTall] = useState(4);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setTall((t) => Math.max(t, longest)), [longest]);
  const cover = (firstPrice(info.cover) ?? 0) * p.people;
  const levels = [tx("hunger.l1"), tx("hunger.l2"), tx("hunger.l3"), tx("hunger.l4"), tx("hunger.l5")];

  if (!show("hunger")) return null;

  const chip = (on: boolean, label: string, fn: () => void, radio = false) => (
    <button
      type="button"
      role={radio ? "radio" : undefined}
      aria-checked={radio ? on : undefined}
      aria-pressed={radio ? undefined : on}
      onClick={() => { mine(); fn(); }}
      className={`min-h-11 rounded-[0.8rem] px-4 text-[1rem] font-bold transition-colors duration-200 ${on ? "bg-white text-basil" : "bg-white/15 text-white hover:bg-white/25"}`}
    >
      {label}
    </button>
  );

  const addAll = () => {
    for (const l of p.lines) {
      if (!hasAmount(l.item.price)) continue;
      for (let i = 0; i < l.qty; i++) add({ key: l.item.slug ?? l.item.name, name: l.item.name, price: euroPrice(l.item.price!) });
    }
    openReserve();
  };

  return (
    <section id="fame" data-stop className="relative scroll-mt-14 md:scroll-mt-20 overflow-clip text-white">
      <div className="wrap grid gap-x-[6vw] pb-[clamp(3rem,7vw,6rem)] pt-[clamp(1.5rem,4vw,3.5rem)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <Pull size="clamp(3rem, 14vw, 8.5rem)" text={tx("hunger.title")} className="max-w-[9ch] text-pink" to={98} />
          <p className="mt-5 max-w-[34ch] text-[1.125rem]">{tx("hunger.sub")}</p>

          <div ref={stageRef} className="relative mt-6 lg:mt-10">
            <PizzaBites
              src={img((["pizza1", "pizza2", "pizza4", "pizza3"] as const)[seed % 4])}
              n={BITES[lvl]}
              turn={seed}
              className="ml-auto mr-[-16vw] block w-[84vw] max-w-[32rem] lg:-ml-6 lg:mr-0 lg:w-[70%]"
            />
            <button type="button" onClick={() => setAuto((v) => !v)} aria-label={tx(auto ? "nav.pause" : "nav.play")} className="absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-[0.9rem] bg-white/15 motion-reduce:hidden lg:left-auto lg:right-0">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                {auto ? <path d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z" /> : <path d="M7 4.5v15L20 12z" />}
              </svg>
            </button>
            <p className="pointer-events-none absolute bottom-[4%] left-0 max-w-[60%] lg:bottom-auto lg:left-auto lg:right-0 lg:top-1/2 lg:max-w-[38%] lg:-translate-y-1/2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={lvl + locale}
                  initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -16, filter: "blur(8px)", transition: { duration: 0.28 } }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="big block text-[clamp(1.9rem,8.4vw,3.2rem)] [text-shadow:0_2px_16px_rgb(6_40_26/.75)]"
                  style={{ fontStretch: `${62 + lvl * 12}%` }}
                >
                  {levels[lvl]}
                </motion.span>
              </AnimatePresence>
            </p>
          </div>

          <input
            type="range"
            min={0}
            max={4}
            step={0.01}
            value={pos}
            onPointerDown={() => { cancelAnimationFrame(raf.current); mine(); }}
            onPointerUp={settle}
            onPointerCancel={settle}
            onTouchEnd={settle}
            onKeyDown={(e) => {
              const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -4, End: 4 }[e.key];
              if (!d) return;
              e.preventDefault();
              step(d);
            }}
            onChange={(e) => {
              mine();
              at.current = Number(e.target.value);
              setPos(at.current);
              const v = Math.round(at.current);
              if (v !== lvl) {
                setLvl(v);
                navigator.vibrate?.(12);
              }
            }}
            aria-label={tx("hunger.title")}
            aria-valuetext={levels[lvl]}
            className="hunger-range mt-5"
            style={{ "--p": `${pos * 25}%`, "--thumb": THUMB } as React.CSSProperties}
          />

          <div role="radiogroup" className="mt-5 flex flex-wrap gap-2">
            {chip(who === "solo", tx("hunger.solo"), () => setWho("solo"), true)}
            {chip(who === "pair", tx("hunger.pair"), () => setWho("pair"), true)}
            {chip(who === "family", tx("hunger.family"), () => setWho("family"), true)}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {chip(noMeat, tx("hunger.noMeat"), () => setNoMeat((v) => !v))}
            {chip(noMilk, tx("hunger.noMilk"), () => setNoMilk((v) => !v))}
          </div>
        </div>

        {/* drukarka: szczelina i papier */}
        <div className="mt-12 lg:mt-0 lg:self-center">
          <div className="mx-auto max-w-[25rem]">
            <div className="relative z-10 h-3 rounded-full bg-ink" />
            <div className="-mt-1.5 overflow-hidden px-3">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${lvl}${who}${noMeat}${noMilk}${seed}`}
                  initial={{ y: "-102%" }}
                  animate={{ y: 0 }}
                  exit={{ y: 40, opacity: 0, rotate: 2, transition: { duration: 0.14 } }}
                  transition={{ duration: 0.55, ease: [0.2, 0.9, 0.3, 1] }}
                  className="comanda flex flex-col px-5 pt-7"
                  style={{ minHeight: `${14 + tall * 4.5}rem` }}
                  aria-live={auto ? "off" : "polite"}
                >
                  <p className="big text-[1.7rem]">{tx("hunger.ticket")}</p>
                  {p.lines.length === 0 ? (
                    <p className="flex-1 py-6">{tx("hunger.empty")}</p>
                  ) : (
                    <>
                      <ul className="mb-4 mt-4 grid gap-3">
                        {p.lines.map((l) => (
                          <li key={l.cat + l.item.name} className="grid grid-cols-[3.4rem_1fr_auto] items-center gap-x-3 leading-snug">
                            <Plate line={l} n={p.lines.indexOf(l)} on={show("photos")} />
                            <span className="min-w-0">
                              <span className="font-bold">{itemName(l.item.name, locale, l.cat)}</span>
                              {l.item.ing?.length ? <span className="line-clamp-2 text-[0.9rem] opacity-70">{ingredientsText(l.item.ing, locale)}</span> : null}
                            </span>
                            <span className="tabular-nums">{eur((firstPrice(l.item.price) ?? 0) * l.qty)}</span>
                          </li>
                        ))}
                        {cover > 0 && (
                          <li className="grid grid-cols-[3.4rem_1fr_auto] items-baseline gap-x-3 text-[0.95rem] opacity-70">
                            <span />
                            <span>{tx("hunger.cover", { n: p.people })}</span>
                            <span className="tabular-nums">{eur(cover)}</span>
                          </li>
                        )}
                      </ul>
                      <p className="mt-auto flex items-baseline justify-between border-t-2 border-dashed border-ink/25 pt-3">
                        <span className="font-bold">{tx("hunger.total")}</span>
                        <span className="big text-[1.9rem] tabular-nums">{eur(p.sum + cover)}</span>
                      </p>
                    </>
                  )}
                  <p className="mt-3 text-[0.85rem] opacity-70">{tx("hunger.allergy")}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5 px-3">
              <button type="button" onClick={() => { mine(); setSeed((s) => s + 1); }} className="btn bitten flex-1" style={{ "--btn": "#fff", "--btn-ink": "var(--color-red)" } as React.CSSProperties}>
                {tx("hunger.next")} <Next />
              </button>
              <button
                type="button"
                onClick={(e) => (orderingEnabled && p.lines.length ? addAll() : act("menu", e.currentTarget))}
                className="btn bitten flex-1"
                style={{ "--btn": "var(--color-ink)" } as React.CSSProperties}
              >
                {orderingEnabled && p.lines.length ? tx("hunger.add") : tx("menu.title")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Danie wskakuje na rachunek, z liczbą sztuk przy brzegu talerza. */
function Plate({ line, n, on }: { line: Line; n: number; on: boolean }) {
  const f = dishPhoto(line.item, line.cat);
  const src = f && (f.own || on) ? f.small : null;
  if (!src) return <span className="text-center font-bold text-red">{line.qty}</span>;
  return (
    <span className="relative block h-[3.4rem] w-[3.4rem]">
      <motion.img src={src} alt="" width={54} height={54} className={`${f?.round ? "dish-round" : ""} h-full w-full ${f?.own ? "rounded-xl object-cover" : "object-contain"}`} initial={{ scale: 0.3, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 17, delay: 0.3 + n * 0.09 }} />
      <span className="absolute -left-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[0.78rem] font-bold tabular-nums text-white">{line.qty}</span>
    </span>
  );
}
