"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSite } from "@/lib/MenuProvider";
import { useReservation } from "@/lib/ReservationProvider";
import { firstPrice } from "@/lib/dietary";
import { dishPhoto } from "@/lib/dishPhotos";
import { plan, type Line, type Taste, type Who } from "@/lib/hunger";
import { ingredientsText } from "@/lib/ingredients";
import { itemName } from "@/lib/menuItems";
import { euroPrice, hasAmount } from "@/lib/currency";
import { showDish } from "./Banner";
import { Next, Pull, useAct } from "./bits";
import HungerPizza from "./HungerPizza";
import HungerSlider from "./HungerSlider";

/**
 * POMOCNIK: przesuwasz głód (albo gryziesz pizzę palcem), a z drukarki wychodzi gotowa comanda z żywego menu.
 * Każde danie można wymienić osobno. Cały ruch to transform i przezroczystość, więc nic się nie zacina:
 * React liczy tylko przy zmianie poziomu, nigdy w trakcie przesuwania.
 */
const WHO: Who[] = ["solo", "pair", "family"];
const TASTES = [["any", "hunger.any"], ["pizza", "hunger.pizza"], ["meat", "hunger.meat"], ["fish", "hunger.fish"], ["veg", "hunger.noMeat"]] as const;
const eur = (n: number) => `€ ${n.toFixed(2).replace(".", ",")}`;
const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function Hunger() {
  const { tx, img, menu, locale, info, orderingEnabled, show } = useSite();
  const { add, openReserve } = useReservation();
  const act = useAct();
  const [lvl, setLvl] = useState(2);
  const [who, setWho] = useState<Who>("solo");
  const [taste, setTaste] = useState<Taste>("any");
  const [noMilk, setNoMilk] = useState(false);
  const [seed, setSeed] = useState(3);
  const [swaps, setSwaps] = useState<number[]>([]);

  useEffect(() => {
    // każdy gość dostaje inny pierwszy pomysł
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeed(1 + Math.floor(Math.random() * 90));
  }, []);

  /** AUTOMAT: dopóki nikt niczego nie dotknie, głód sam rośnie, a zjedzona pizza przenika w następną. */
  const [auto, setAuto] = useState(true);
  const [near, setNear] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto || !near || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => {
      if (lvl === 4) setSeed((s) => s + 1);
      setSwaps([]);
      setLvl(lvl === 4 ? 0 : lvl + 1);
    }, lvl === 4 ? 2900 : 2400);
    return () => clearTimeout(id);
  }, [auto, near, lvl]);

  const mine = useCallback(() => setAuto(false), []);
  const pick = useCallback((v: number) => { setSwaps([]); setLvl(v); }, []);
  const bite = () => {
    mine();
    navigator.vibrate?.(12);
    if (lvl === 4) setSeed((s) => s + 1);
    pick(lvl === 4 ? 0 : lvl + 1);
  };

  const p = useMemo(() => plan(menu, lvl + 1, who, { taste, noMilk }, seed, swaps), [menu, lvl, who, taste, noMilk, seed, swaps]);
  // paragon ma zawsze długość najdłuższego z pięciu, więc automat nie przesuwa strony pod palcem
  const longest = useMemo(() => Math.max(...[1, 2, 3, 4, 5].map((l) => plan(menu, l, who, { taste, noMilk }, seed).lines.length)), [menu, who, taste, noMilk, seed]);
  const [tall, setTall] = useState(4);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setTall((t) => Math.max(t, longest)), [longest]);
  const cover = (firstPrice(info.cover) ?? 0) * p.people;
  const total = eur(p.sum + cover);
  const levels = [tx("hunger.l1"), tx("hunger.l2"), tx("hunger.l3"), tx("hunger.l4"), tx("hunger.l5")];

  if (!show("hunger")) return null;

  const set = (fn: () => void) => () => { mine(); setSwaps([]); fn(); };
  const addAll = () => {
    for (const l of p.lines) {
      if (!hasAmount(l.item.price)) continue;
      for (let i = 0; i < l.qty; i++) add({ key: l.item.slug ?? l.item.name, name: l.item.name, price: euroPrice(l.item.price!) });
    }
    openReserve();
  };
  const at = WHO.indexOf(who);
  const chip = (on: boolean) => `min-h-11 flex-none whitespace-nowrap rounded-[0.8rem] px-4 text-[1rem] font-bold transition-[background-color,color,scale] duration-200 active:scale-95 ${on ? "bg-white text-basil" : "bg-white/15 text-white"}`;

  return (
    <section id="fame" data-stop className="relative scroll-mt-14 md:scroll-mt-20 overflow-clip text-white">
      <div className="wrap grid gap-x-[6vw] pb-[clamp(3rem,7vw,6rem)] pt-[clamp(1.5rem,4vw,3.5rem)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="min-w-0">
          <Pull size="clamp(3rem, 14vw, 8.5rem)" text={tx("hunger.title")} className="max-w-[9ch] text-pink" to={98} />
          <p className="mt-5 max-w-[34ch] text-[1.125rem]">{tx("hunger.sub")}</p>

          <div role="radiogroup" className="relative mt-6 grid max-w-[30rem] grid-cols-3 rounded-[1.05rem] bg-white/15 p-1">
            <span aria-hidden="true" className="absolute inset-y-1 left-1 w-[calc((100%-.5rem)/3)] rounded-[0.85rem] bg-white transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]" style={{ transform: `translateX(${at * 100}%)` }} />
            {WHO.map((w) => (
              <button key={w} type="button" role="radio" aria-checked={who === w} onClick={set(() => setWho(w))} className={`relative min-h-11 px-1 text-[clamp(.9rem,3.9vw,1.02rem)] font-bold leading-tight transition-colors duration-300 ${who === w ? "text-basil" : "text-white"}`}>
                {tx(`hunger.${w}`)}
              </button>
            ))}
          </div>

          <div ref={stage} className="relative mt-3 lg:mt-8">
            <button type="button" onClick={bite} aria-label={tx("footer.bite")} className="mx-auto block w-[74vw] max-w-[26rem] rounded-full [-webkit-tap-highlight-color:transparent] lg:mx-0">
              <HungerPizza src={img((["pizza1", "pizza2", "pizza4", "pizza3"] as const)[seed % 4])} lvl={lvl} turn={seed} className="w-full" />
            </button>
            <button type="button" onClick={() => setAuto((v) => !v)} aria-label={tx(auto ? "nav.pause" : "nav.play")} className="absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-[0.9rem] bg-white/15 motion-reduce:hidden lg:left-auto lg:right-0">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                {auto ? <path d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z" /> : <path d="M7 4.5v15L20 12z" />}
              </svg>
            </button>
          </div>
          <div className="mt-3 flex min-h-[3.4rem] items-end justify-between gap-3">
            <div className="relative min-w-0 flex-1">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={lvl + locale}
                  initial={{ opacity: 0, transform: "translateY(18px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  exit={{ opacity: 0, transform: "translateY(-12px)", transition: { duration: 0.14 } }}
                  transition={{ duration: 0.36, ease: EASE }}
                  className="big text-[clamp(1.9rem,8.6vw,3.2rem)]"
                  style={{ fontStretch: `${62 + lvl * 9}%` }}
                >
                  {levels[lvl]}
                </motion.p>
              </AnimatePresence>
            </div>
            <p key={total} className="pop flex-none rounded-[0.7rem] bg-white px-3 py-1.5 text-[1.1rem] font-bold tabular-nums text-basil">{total}</p>
          </div>

          <div className="mt-1">
            <HungerSlider value={lvl} label={tx("hunger.title")} text={levels[lvl]} onPick={pick} onTouch={mine} />
          </div>

          <div data-lenis-prevent-wheel="" className="noscroll -mx-[clamp(1.25rem,5vw,4rem)] mt-2 flex gap-2 overflow-x-auto px-[clamp(1.25rem,5vw,4rem)] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            <div role="radiogroup" className="contents">
              {TASTES.map(([t, k]) => (
                <button key={t} type="button" role="radio" aria-checked={taste === t} onClick={set(() => setTaste(t))} className={chip(taste === t)}>{tx(k)}</button>
              ))}
            </div>
            <button type="button" aria-pressed={noMilk} onClick={set(() => setNoMilk((v) => !v))} className={chip(noMilk)}>{tx("hunger.noMilk")}</button>
          </div>
        </div>

        {/* drukarka: szczelina i papier */}
        <div className="mt-8 min-w-0 lg:mt-0 lg:self-center">
          <div className="mx-auto max-w-[25rem]">
            <div className="relative z-10 h-3 rounded-full bg-ink" />
            <div className="-mt-1.5 overflow-hidden px-3" style={{ minHeight: `${14 + tall * 4.5}rem` }}>
              <AnimatePresence mode="wait" initial={false}>
                {/* rusza się opakowanie, a ząbkowany papier w środku jest gotowym obrazkiem */}
                <motion.div
                  key={`${lvl}${who}${taste}${noMilk}${seed}`}
                  initial={{ transform: "translateY(-102%)" }}
                  animate={{ transform: "translateY(0%)" }}
                  exit={{ opacity: 0, transform: "translateY(36px)", transition: { duration: 0.13 } }}
                  transition={{ duration: 0.5, ease: [0.2, 0.9, 0.3, 1] }}
                  aria-live={auto ? "off" : "polite"}
                >
                  <div className="comanda flex flex-col px-4 pt-7" style={{ minHeight: `${14 + tall * 4.5}rem` }}>
                    <p className="big px-1 text-[1.7rem]">{tx("hunger.ticket")}</p>
                    {p.lines.length === 0 ? (
                      <p className="flex-1 px-1 py-6">{tx("hunger.empty")}</p>
                    ) : (
                      <>
                        <ul className="mb-3 mt-3 grid gap-1.5">
                          {p.lines.map((l, i) => (
                            <Row key={i} line={l} photos={show("photos")} swap={() => { mine(); setSwaps((s) => { const n = [...s]; n[i] = (n[i] ?? 0) + 1; return n; }); }} />
                          ))}
                          {cover > 0 && (
                            <li className="flex items-baseline justify-between gap-x-3 px-1 pt-1 text-[0.95rem] opacity-70">
                              <span>{tx("hunger.cover", { n: p.people })}</span>
                              <span className="tabular-nums">{eur(cover)}</span>
                            </li>
                          )}
                        </ul>
                        <p className="mt-auto flex items-baseline justify-between border-t-2 border-dashed border-ink/25 px-1 pt-3">
                          <span className="font-bold">{tx("hunger.total")}</span>
                          <span key={total} className="pop big text-[1.9rem] tabular-nums">{total}</span>
                        </p>
                      </>
                    )}
                    <p className="mt-3 px-1 text-[0.85rem] opacity-70">{tx("hunger.allergy")}</p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5 px-3">
              <button type="button" onClick={set(() => setSeed((s) => s + 1))} className="btn bitten flex-1" style={{ "--btn": "#fff", "--btn-ink": "var(--color-red)" } as React.CSSProperties}>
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

/** Pozycja na rachunku: dotknięcie otwiera danie w menu, strzałki wymieniają tylko je. */
function Row({ line, photos, swap }: { line: Line; photos: boolean; swap: () => void }) {
  const { tx, locale } = useSite();
  const f = dishPhoto(line.item, line.cat);
  const src = f && (f.own || photos) ? f.small : null;
  const name = itemName(line.item.name, locale, line.cat);
  const [spin, setSpin] = useState(0);
  return (
    <li className="grid grid-cols-[1fr_auto] items-center">
      <button key={name} type="button" onClick={() => showDish(`${line.cat}/${line.item.name}`)} className={`${spin ? "rise-in" : ""} grid min-h-[3.9rem] min-w-0 grid-cols-[3.4rem_1fr_auto] items-center gap-x-2.5 rounded-[0.8rem] text-left leading-snug`}>
        {src ? (
          <span className="relative block h-[3.4rem] w-[3.4rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" width={54} height={54} decoding="async" className={`h-full w-full ${f?.own ? "rounded-xl object-cover" : "object-contain"}`} />
            {line.qty > 1 && <span className="absolute -left-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[0.78rem] font-bold tabular-nums text-white">{line.qty}</span>}
          </span>
        ) : (
          <span className="text-center font-bold text-red">{line.qty}</span>
        )}
        <span className="min-w-0">
          <span className="font-bold">{name}</span>
          {line.item.ing?.length ? <span className="line-clamp-2 text-[0.87rem] opacity-70">{ingredientsText(line.item.ing, locale)}</span> : null}
        </span>
        <span className="tabular-nums">{eur((firstPrice(line.item.price) ?? 0) * line.qty)}</span>
      </button>
      {line.alts.length > 1 ? (
        <button type="button" onClick={() => { setSpin((n) => n + 1); swap(); }} aria-label={tx("hunger.swap", { n: name })} className="-mr-1.5 grid h-12 w-10 place-items-center text-red">
          <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]" style={{ transform: `rotate(${spin * 180}deg)` }} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.3 4l1.7-2M20 20v-5h-5" /></svg>
        </button>
      ) : <span className="w-2" />}
    </li>
  );
}
