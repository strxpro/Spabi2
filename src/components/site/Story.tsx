"use client";

import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import CountryFlag from "@/components/CountryFlag";
import { LOCALE_FLAG, LOCALES } from "@/i18n/config";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/lib/MenuProvider";
import { Next, Pull, useAct } from "./bits";

/**
 * OPIS KLIENTA, cały, słowo w słowo, opowiedziany jak relacja w telefonie: pięć ujęć, które same idą dalej.
 * Nad tekstem jest czerwony stół widziany z góry i to on opowiada:
 * 1 pocztówka z lokalem (najpierw adres, potem obraca się na zdjęcie), 2 na miejscu / na wynos / z dostawą, 3 stół się zapełnia, 4 kawałki idą do gości, 5 pies, karta, flagi.
 * Rzeczy zostają na stole między ujęciami i się przesuwają, zamiast znikać i wracać.
 * Słowa zapalają się w tempie czytania, równo z kreską postępu, a stół lekko przechyla się za palcem, myszą albo telefonem.
 * Przytrzymanie zatrzymuje, dotknięcie i przesunięcie palcem zmienia ujęcie, podkreślone słowa to przyciski.
 */

/** Pozycja na stole: środek x i y w %, szerokość w %, obrót. `null` = nie ma tego na stole. */
type Pose = [number, number, number, number] | null;
type Prop = { id: string; src?: string; at: [Pose, Pose, Pose, Pose, Pose]; wait?: number; z?: number; from?: [number, number] };

const D = "/img/dish/";
const T = "/img/tavola/";
const PROPS: Prop[] = [
  // talerze: najpierw kawałek pizzy, potem siada do nich czwórka gości
  { id: "plate", src: `${T}plate.webp`, at: [null, [25, 32, 48, 0], null, [17, 24, 32, 0], null], z: 1 },
  { id: "napkin", src: `${T}napkin.webp`, at: [[13, 80, 34, -24], null, null, null, null], wait: 1, z: 0, from: [-60, 20] },
  { id: "bowl", src: `${T}chilli.webp`, at: [[88, 86, 23, 0], [90, 88, 22, 30], null, null, null], wait: 2, z: 1, from: [60, 30] },
  { id: "p2", src: `${T}plate.webp`, at: [null, null, null, [83, 24, 32, 0], null], wait: 1, z: 1, from: [60, -40] },
  { id: "p3", src: `${T}plate.webp`, at: [null, null, null, [17, 77, 32, 0], null], wait: 2, z: 1, from: [-60, 40] },
  { id: "p4", src: `${T}plate.webp`, at: [null, null, null, [83, 77, 32, 0], null], wait: 3, z: 1, from: [60, 40] },
  // na miejscu, na wynos, z dostawą
  { id: "s1", src: `${T}slice1.webp`, at: [null, [25, 31, 31, 24], null, [17, 23, 21, 24], null], wait: 1, z: 6 },
  { id: "box", src: `${T}box.webp`, at: [null, [73, 32, 48, 4], null, null, null], wait: 2, z: 3, from: [70, -20] },
  { id: "bag", src: `${T}bag.webp`, at: [null, [50, 76, 46, 16], null, null, null], wait: 4, z: 4, from: [0, 80] },
  // cała karta na stole
  { id: "pizza", src: `${D}bufalina.webp`, at: [null, null, [49, 49, 43, 0], [50, 50, 42, 40], [77, 31, 46, 70]], z: 4 },
  { id: "board", src: `${D}taglierino-spabi.webp`, at: [null, null, [16, 23, 34, 0], null, null], wait: 1, z: 3, from: [-60, -30] },
  { id: "focaccia", src: `${D}milano.webp`, at: [null, null, [83, 25, 35, 0], null, null], wait: 2, z: 3, from: [60, -30] },
  { id: "meat", src: `${D}entrecote.webp`, at: [null, null, [84, 72, 34, 0], null, null], wait: 3, z: 3, from: [60, 20] },
  { id: "fries", src: `${D}patatine.webp`, at: [null, null, [16, 74, 32, 0], null, null], wait: 4, z: 3, from: [-60, 20] },
  { id: "cake", src: `${D}tiramisu.webp`, at: [null, null, [47, 92, 25, 0], null, null], wait: 5, z: 5, from: [0, 60] },
  { id: "beer", src: `${T}beer.webp`, at: [null, null, [42, 9, 15, 0], null, null], wait: 6, z: 5, from: [0, -60] },
  { id: "wine", src: `${T}wine.webp`, at: [null, null, [58, 10, 14, 0], null, null], wait: 7, z: 5, from: [0, -60] },
  // kawałki wychodzą ze środka pizzy i lądują na talerzach
  { id: "s2", src: `${T}slice2.webp`, at: [null, null, null, [83, 23, 21, 80], null], wait: 5, z: 6, from: [-110, 90] },
  { id: "s3", src: `${T}slice1.webp`, at: [null, null, null, [17, 76, 21, -40], null], wait: 6, z: 6, from: [110, -90] },
  { id: "s4", src: `${T}slice2.webp`, at: [null, null, null, [83, 76, 21, 150], null], wait: 7, z: 6, from: [-110, -90] },
  { id: "dog", src: `${T}dog.webp`, at: [null, null, null, null, [35, 73, 63, 0]], wait: 2, z: 8, from: [0, 170] },
];

type Bit = { text: string; act?: string };
const parse = (s: string): Bit[] => {
  const out: Bit[] = [];
  let last = 0;
  for (const m of s.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    out.push({ text: m[2], act: m[1].trim() });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out;
};

const quiet = {
  sub: (f: () => void) => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  },
  get: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};

export default function Story() {
  const { tx, show, img, info } = useSite();
  const act = useAct();
  const root = useRef<HTMLElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [hold, setHold] = useState(false);
  const [stop, setStop] = useState(false);
  const reduce = useSyncExternalStore(quiet.sub, quiet.get, () => false);
  const drag = useRef<{ x: number; y: number; t: number } | null>(null);
  const paras = useMemo(
    () => (["story.p1", "story.p2", "story.p3", "story.p4", "story.p5"] as const).map((k, n) => ({ n, bits: parse(tx(k)) })).filter((p) => p.bits.some((b) => b.text.trim())),
    [tx]
  );
  const last = paras.length - 1;
  const cur = Math.min(i, last);
  /** Ujęcie trzyma się swojego akapitu, także gdy właściciel wyczyści któryś w panelu. */
  const scene = seen ? (paras[cur]?.n ?? 0) : -1;
  const long = paras[cur]?.bits.reduce((s, b) => s + b.text.length, 0) ?? 0;
  const run = near && !hold && !stop && !reduce;
  /** Czas ujęcia: spokojne tempo czytania. */
  const time = Math.max(6500, 2600 + long * 52);

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.intersectionRatio > 0.45);
        if (e.intersectionRatio > 0.45) setSeen(true);
      },
      { threshold: [0, 0.46, 0.8] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [paras.length]);

  // głębia: rzeczy bliżej patrzącego przesuwają się mocniej (mysz, a na Androidzie też przechylenie telefonu)
  useEffect(() => {
    const el = table.current;
    const sec = root.current;
    if (!el || !sec || !near || reduce) return;
    const set = (x: number, y: number) => {
      el.style.setProperty("--mx", Math.max(-1, Math.min(1, x)).toFixed(3));
      el.style.setProperty("--my", Math.max(-1, Math.min(1, y)).toFixed(3));
    };
    const mouse = (e: PointerEvent) => e.pointerType === "mouse" && set((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
    let zero: number | null = null;
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      zero ??= e.beta;
      set(e.gamma / 22, (e.beta - zero) / 22);
    };
    sec.addEventListener("pointermove", mouse, { passive: true });
    window.addEventListener("deviceorientation", tilt, { passive: true });
    return () => {
      sec.removeEventListener("pointermove", mouse);
      window.removeEventListener("deviceorientation", tilt);
    };
  }, [near, reduce]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // sos rozprowadza się razem z przewijaniem, a stół kładzie się pod wzrok gościa
        gsap.fromTo(".sugo", { rotate: -26, scale: 0.86 }, { rotate: 16, scale: 1.06, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
        gsap.fromTo(".tilt", { rotateX: 46, scale: 0.86 }, { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".tilt", start: "top bottom", end: "center 58%", scrub: 0.5 } });
      });
    },
    { scope: root }
  );

  if (!show("story") || last < 0) return null;

  const to = (n: number) => {
    setI(Math.min(last, Math.max(0, n)));
    setStop(false);
  };
  const shift = (px: number | null) => {
    const el = table.current;
    if (!el) return;
    el.style.transition = px === null ? "translate .5s var(--ease-out-expo)" : "none";
    el.style.translate = `${px ?? 0}px`;
  };
  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button) return;
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    setHold(true);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    // na końcach stawia opór jak gumka
    if (Math.abs(dx) > 6) shift(dx * ((dx > 0 && cur === 0) || (dx < 0 && cur === last) ? 0.12 : 0.45));
  };
  /** Dotknięcie zmienia ujęcie tylko na stole (`data-tap`), nie w tekście. */
  const up = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    setHold(false);
    shift(null);
    if (!d || e.type === "pointercancel") return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 44) return to(cur + (dx < 0 ? 1 : -1));
    if (!e.currentTarget.dataset.tap || Math.abs(dx) > 8 || Math.abs(e.clientY - d.y) > 8 || e.timeStamp - d.t > 350) return;
    const r = e.currentTarget.getBoundingClientRect();
    const back = e.clientX - r.left < r.width * 0.32;
    to(back ? cur - 1 : cur === last ? 0 : cur + 1);
  };

  /** Rzecz na stole: spada z góry, przesuwa się między ujęciami, odjeżdża na bok. */
  const place = (p: Prop): React.CSSProperties => {
    const pose = scene < 0 ? null : p.at[scene];
    // skąd wjeżdża i dokąd odjeżdża: najbliższe ujęcie, w którym jest na stole
    const ref = pose ?? p.at.slice(scene + 1).find(Boolean) ?? [...p.at.slice(0, scene + 1)].reverse().find(Boolean) ?? p.at.find(Boolean)!;
    const [x, y, w, r] = ref!;
    const [fx, fy] = p.from ?? [0, -40];
    const wait = pose ? (p.wait ?? 0) * 95 : 0;
    return {
      left: `${x}%`,
      top: `${y}%`,
      width: `${w}%`,
      zIndex: p.z,
      opacity: pose ? 1 : 0,
      visibility: pose ? "visible" : "hidden",
      translate: `calc(var(--mx, 0) * ${(p.z ?? 1) * -2.2}px) calc(var(--my, 0) * ${(p.z ?? 1) * -1.7}px)`,
      transform: `translate(-50%,-50%) translate(${pose ? 0 : fx}%, ${pose ? 0 : fy}%) rotate(${pose ? r : r + (fx || 40) * 0.6}deg) scale(${pose ? 1 : 1.12})`,
      transition: pose
        ? `transform .85s ${wait}ms cubic-bezier(.2,1.25,.35,1), left .85s var(--ease-out-expo), top .85s var(--ease-out-expo), width .85s var(--ease-out-expo), opacity .22s ${wait}ms, translate .5s var(--ease-out-expo), visibility 0s`
        : "transform .4s cubic-bezier(.5,0,.8,.4), opacity .28s .06s, visibility 0s .4s",
    };
  };
  const on = (n: number) => scene === n;
  const arrow = "bitten hidden h-12 w-12 flex-none place-items-center rounded-[0.9rem] bg-white text-red transition-opacity disabled:opacity-35 md:grid";

  return (
    <section ref={root} id="benvenuti" data-stop className="relative scroll-mt-14 overflow-clip text-white md:scroll-mt-20">
      <div aria-hidden="true" className="sugo absolute -right-[46vw] top-[1rem] aspect-square w-[125vw] md:-right-[9vw] md:top-1/2 md:-mt-[27vw] md:w-[54vw]" />
      <div className="wrap relative pb-[clamp(2rem,5vw,4rem)] pt-[clamp(1rem,4vw,4rem)] md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] md:items-center md:gap-x-[5vw]">
        <Pull size="clamp(2.9rem, 12.4vw, 6.4rem)" text={tx("story.title")} className="max-w-[11ch] md:col-start-1 md:self-end" to={90} />

        {/* stół */}
        <div className="mt-3 [perspective:900px] max-md:-mx-3 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0">
          <div className="tilt [transform-origin:50%_100%]">
            <div ref={table} aria-hidden="true" data-tap="1" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="relative touch-pan-y aspect-[6/5] w-full cursor-pointer select-none max-md:mx-auto max-md:max-w-[54svh]">
              {PROPS.map((p) => (
                <span key={p.id} className={`pointer-events-none absolute block aspect-square ${near ? "will-change-transform" : ""}`} style={place(p)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt="" width={420} height={420} draggable={false} className={`h-full w-full ${p.id === "dog" ? "wag" : "table-shadow"} ${p.id === "pizza" ? "cut" : ""}`} data-cut={p.id === "pizza" && scene === 3} />
                  {(p.id === "pizza" || p.id === "s1") && scene > 0 && p.at[scene] && [20, 44, 62].map((x, k) => <span key={x} className="steam" style={{ left: `${x}%`, animationDelay: `${0.9 + k * 1.15}s` }} />)}
                </span>
              ))}
              {/* 1: dwie odbitki od klienta. Mniejsza z wejściem leży pod spodem, a duża przylatuje jak pocztówka:
                  najpierw widać adres i znaczek, potem obraca się na zdjęcie całej werandy */}
              <span className="print pointer-events-none absolute block" style={{ left: "70%", top: "76%", width: "43%", aspectRatio: "700 / 510", zIndex: 1, transform: `translate(-50%,-50%) translate(${on(0) ? "0,0" : "70%,60%"}) rotate(${on(0) ? 7 : 34}deg)`, opacity: on(0) ? 1 : 0, transition: on(0) ? "transform .9s .1s cubic-bezier(.2,1.15,.35,1), opacity .2s .1s" : "transform .4s, opacity .25s" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img("entrance")} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
              </span>
              <span className="pointer-events-none absolute block [perspective:900px]" style={{ left: "49%", top: "40%", width: "94%", aspectRatio: "1600 / 830", zIndex: 3, transform: `translate(-50%,-50%) translate(${on(0) ? "0,0" : "-46%,-70%"}) rotate(${on(0) ? -4 : -22}deg)`, opacity: on(0) ? 1 : 0, transition: on(0) ? "transform .95s .3s cubic-bezier(.2,1.1,.35,1), opacity .2s .3s" : "transform .4s, opacity .25s" }}>
                <span className="absolute inset-0 block [transform-style:preserve-3d]" style={{ transform: `rotateY(${on(0) ? 0 : -180}deg)`, transition: on(0) ? "transform 1.15s 1.05s cubic-bezier(.45,0,.15,1)" : "transform 0s .4s" }}>
                  <span className="print absolute inset-0 block overflow-hidden [backface-visibility:hidden]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img("facade")} alt="" draggable={false} className="h-full w-full object-cover object-[60%_30%]" />
                  </span>
                  <span className="print absolute inset-0 flex items-end bg-white text-ink [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img("logo")} alt="" draggable={false} className="absolute left-[6%] top-1/2 w-[39%] -translate-y-1/2 rotate-[-5deg]" />
                    <span className="absolute inset-y-[10%] left-1/2 w-px bg-ink/25" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/img/pizza-1.webp" alt="" draggable={false} className="absolute right-[6%] top-[9%] w-[17%] border-2 border-dotted border-ink/25 p-[1%]" />
                    <svg viewBox="0 0 120 80" className="absolute right-[19%] top-[2%] w-[24%] rotate-[-10deg]" fill="none" stroke="var(--color-red)" strokeWidth="2" opacity=".7"><circle cx="40" cy="40" r="27" /><circle cx="40" cy="40" r="19" /><path d="M66 26q12-9 24 0t24 0M69 40q12-9 24 0t24 0M66 54q12-9 24 0t24 0" /></svg>
                    <span className="mb-[4.5%] ml-[54%] grid w-[42%] gap-1.5 font-display text-[clamp(.7rem,3vw,1.05rem)] leading-tight md:text-[clamp(.8rem,1.25vw,1.15rem)]">
                      {["Spabi Next", info.street, info.city].map((l) => <span key={l} className="border-b border-ink/25 pb-[3%]">{l}</span>)}
                    </span>
                  </span>
                </span>
              </span>
              <svg viewBox="0 0 400 400" className="pointer-events-none absolute" style={{ left: "62%", top: "34%", width: "19%", zIndex: 7, transformOrigin: "50% 95%", transform: `translate(-50%,-60%) translateY(${on(0) ? 0 : -160}%)`, opacity: on(0) ? 1 : 0, transition: on(0) ? "transform .7s 2.15s cubic-bezier(.3,1.6,.5,1), opacity .15s 2.15s" : "transform .3s, opacity .2s", filter: "drop-shadow(0 8px 8px rgb(40 0 4 / .45))" }}>
                <path fill="var(--color-red)" d="M200 24 C126 24 68 82 68 156 C68 252 200 378 200 378 C200 378 332 252 332 156 C332 82 274 24 200 24 Z" />
                <path fill="#fff" d="M138 112 Q200 78 262 112 L208 222 Q200 236 192 222 Z" />
              </svg>
              {/* 5: karta płatnicza (zmyślona, bez marki) i sześć flag na wykałaczkach */}
              <span className="pointer-events-none absolute block rounded-[7%/11%] bg-ink" style={{ left: "24%", top: "24%", width: "42%", aspectRatio: 1.586, zIndex: 5, transform: `translate(-50%,-50%) translate(${on(4) ? 0 : -130}%,0) rotate(${on(4) ? -11 : -50}deg)`, opacity: on(4) ? 1 : 0, transition: on(4) ? "transform .8s .3s cubic-bezier(.2,1.25,.35,1), opacity .2s .3s" : "transform .35s, opacity .25s", background: "linear-gradient(120deg, var(--color-ink), #4a1a20 55%, var(--color-ink))", boxShadow: "0 10px 18px rgb(60 0 6 / .45)" }}>
                <span className="absolute left-[9%] top-[34%] h-[24%] w-[17%] rounded-[18%] bg-gradient-to-br from-[#ffe2a6] to-[#c9954a]" />
                <svg viewBox="0 0 24 24" className="absolute left-[31%] top-[35%] h-[22%]" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><path d="M6 8q3 4 0 8M11 5.5q5 6.5 0 13M16 3q7 9 0 18" /></svg>
                <span className="absolute bottom-[15%] left-[9%] h-[7%] w-[52%] rounded-full bg-white/40" />
                <span className="absolute bottom-[13%] right-[9%] h-[24%] w-[18%] rounded-full bg-[radial-gradient(circle_at_35%_50%,var(--color-red)_0_48%,#0000_49%),radial-gradient(circle_at_68%_50%,var(--color-pink)_0_48%,#0000_49%)]" />
              </span>
              {/* na dużym ekranie kreski są z boku, więc pies dostaje własną krawędź */}
              <span className="pointer-events-none absolute hidden h-1 rounded-full bg-white md:block" style={{ left: "2%", right: "28%", top: "102.4%", zIndex: 7, transformOrigin: "0 50%", transform: `scaleX(${on(4) ? 1 : 0})`, transition: "transform .5s var(--ease-out-expo)" }} />
              {LOCALES.map((l, n) => {
                const a = (n / LOCALES.length) * Math.PI * 2 - 0.5;
                return (
                  <span key={l} className="pointer-events-none absolute block" style={{ left: `${77 + Math.cos(a) * 14}%`, top: `${31 + Math.sin(a) * 15}%`, width: "9%", zIndex: 6 + n, transformOrigin: "0 100%", transform: `translate(0,-100%) translateY(${on(4) ? 0 : -180}%) rotate(${on(4) ? (n % 2 ? 5 : -4) : 20}deg)`, opacity: on(4) ? 1 : 0, transition: on(4) ? `transform .55s ${0.65 + n * 0.08}s cubic-bezier(.3,1.6,.5,1), opacity .12s ${0.65 + n * 0.08}s` : "transform .3s, opacity .2s" }}>
                    <span className="absolute left-0 top-0 h-[210%] w-[7%] min-w-[2px] rounded-full bg-[#e9c48f]" />
                    <span className="flag flag-on relative block"><CountryFlag iso={LOCALE_FLAG[l]} className="block h-auto w-full" /></span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative z-10 md:col-start-1 md:mt-8 md:self-start">
          {/* kreski jak w relacji: krawędź stołu, na której pies opiera łapy */}
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1.5">
              {paras.map((p, n) => (
                <button key={p.n} type="button" aria-label={`${n + 1} / ${paras.length}`} aria-current={n === cur ? "true" : undefined} onClick={() => to(n)} className="grid h-9 flex-1 place-items-center">
                  <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/30">
                    <span
                      key={n === cur ? `on${cur}` : "off"}
                      className="absolute inset-0 origin-left bg-white"
                      style={
                        n === cur && !reduce && !(stop && cur === last)
                          ? { animation: `fill ${time}ms linear both`, animationPlayState: run ? "running" : "paused" }
                          : { transform: `scaleX(${n <= cur ? 1 : 0})` }
                      }
                      onAnimationEnd={() => (cur === last ? setStop(true) : setI(cur + 1))}
                    />
                  </span>
                </button>
              ))}
            </div>
            {!reduce && (
              <button type="button" aria-label={tx(stop ? "nav.play" : "nav.pause")} onClick={() => (stop && cur === last ? to(0) : setStop(!stop))} className="grid h-11 w-11 flex-none place-items-center rounded-[0.85rem] bg-white/15">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                  {stop ? <path d="M7 4.5v15L20 12z" /> : <path d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z" />}
                </svg>
              </button>
            )}
            <button type="button" className={arrow} aria-label={tx("nav.prev")} disabled={cur === 0} onClick={() => to(cur - 1)}><Next className="rotate-180" /></button>
            <button type="button" className={arrow} aria-label={tx("nav.next")} disabled={cur === last} onClick={() => to(cur + 1)}><Next /></button>
          </div>

          {/* wszystkie akapity leżą w jednym miejscu: wysokość się nie zmienia, menu pod spodem nie skacze */}
          <div
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") { setHold(false); drag.current = null; shift(null); } }}
            className="mt-2 grid touch-pan-y md:mt-5"
          >
            {paras.map((p, n) => {
              const here = n === cur;
              const all = p.bits.reduce((a, b) => a + b.text.length, 0) || 1;
              let gone = 0;
              /** Każde słowo zapala się wtedy, gdy mija je kreska postępu. */
              const say = (text: string) =>
                text.split(/(\s+)/).map((w, k) => {
                  const from = gone / all;
                  gone += w.length;
                  if (!w.trim()) return <Fragment key={k}>{w}</Fragment>;
                  return <span key={k} className={here && !reduce && !(stop && cur === last) ? "say" : ""} style={{ animationDelay: `${Math.round(time * (0.015 + from * 0.8))}ms`, animationPlayState: run ? "running" : "paused" }}>{w}</span>;
                });
              return (
                <p
                  key={`${p.n}${here ? "on" : ""}`}
                  inert={!here}
                  className="font-display text-[clamp(1.25rem,5.4vw,1.9rem)] font-[620] leading-[1.24] [--key-hover:var(--color-red)] [--key:var(--color-pink)] [font-stretch:84%] [grid-area:1/1] [overflow-wrap:anywhere] md:text-[clamp(1.4rem,2.15vw,2.1rem)]"
                  style={{ opacity: here ? 1 : 0, animation: here && !reduce ? "swap .55s var(--ease-out-expo)" : "none" }}
                >
                  {p.bits.map((b, k) =>
                    b.act ? (
                      // <a>, nie <button>: przycisk nie łamie się między wierszami
                      <a
                        key={k}
                        role="button"
                        tabIndex={0}
                        className="key cursor-pointer"
                        onFocus={(e) => e.currentTarget.matches(":focus-visible") && setStop(true)}
                        onClick={(e) => act(b.act!, e.currentTarget)}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" && e.key !== " ") return;
                          e.preventDefault();
                          act(b.act!, e.currentTarget);
                        }}
                      >
                        {say(b.text)}
                      </a>
                    ) : (
                      <Fragment key={k}>{say(b.text)}</Fragment>
                    )
                  )}
                </p>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
