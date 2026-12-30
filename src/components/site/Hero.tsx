"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/lib/MenuProvider";
import Banner from "./Banner";
import { Next, StatusLine, useAct } from "./bits";
import { useStage } from "./Stage";
import Stars from "./Stars";

/**
 * HERO = zdjęcie i logo klienta, rozcięte na warstwy.
 * Po ekranie ładowania weranda jest ciemna, a potem zapalają się kolejne okna, od drzwi w lewo.
 * Przy przewijaniu logo zachodzi za dach jak księżyc. Dotknięcie lokalu gasi światła, a gwiazdy świecą wtedy mocniej.
 * Za dachem stoi mała, ledwie widoczna łuna w czerwieni strony. Zdjęcie zawsze sięga poza ekran: brzegu nie da się odsłonić palcem.
 * Dwa przyciski leżą na ulicy, pod kciukiem.
 */

/** Pola okien w % szerokości zdjęcia (słupki werandy). Kolejność = kolejność zapalania. */
const PANES: [number, number][] = [
  [56.5, 66], [66, 80.4], [37.8, 56.5], [20.9, 37.8], [10, 20.9], [0, 10], [80.4, 100],
];

export default function Hero() {
  const { tx, img, tel, show } = useSite();
  const act = useAct();
  const { ready } = useStage();
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [lights, setLights] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setLights(true), 700);
    return () => clearTimeout(id);
  }, [ready]);

  // na telefonie widać kawałek lokalu: kadr sam przejeżdża wzdłuż werandy, palcem też można
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const max = () => el.scrollWidth - el.clientWidth;
    el.scrollLeft = max() * 0.78;
    const stop = () => { touched.current = true; };
    el.addEventListener("pointerdown", stop, { passive: true });
    el.addEventListener("touchstart", stop, { passive: true });
    let raf = 0;
    if (ready && max() > 40 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const a = max() * 0.78;
      const b = max() * 0.42;
      const t0 = performance.now() + 1500;
      const f = (n: number) => {
        if (touched.current) return;
        const t = Math.min(1, Math.max(0, (n - t0) / 6500));
        el.scrollLeft = a + (b - a) * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        if (t < 1) raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    }
    const show = () => {
      touched.current = true;
      setTimeout(() => el.scrollTo({ left: max() * 0.2, behavior: "smooth" }), 700);
    };
    window.addEventListener("spabi-veranda", show);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("touchstart", stop);
      window.removeEventListener("spabi-veranda", show);
    };
  }, [ready]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
        gsap.to(".hero-logo", { yPercent: 92, scale: 0.94, ease: "none", scrollTrigger: st });
        gsap.to(".hero-sky", { yPercent: 16, ease: "none", scrollTrigger: st });
        gsap.to(".hero-house", { yPercent: 9, ease: "none", scrollTrigger: st });
      });
    },
    { scope: root }
  );

  /** Zapalanie, a potem jedna z lamp od czasu do czasu mrugnie. */
  const flicker = (i: number) => (lights ? `lamp .62s ${0.12 + i * 0.13}s both${i === 1 ? ", tremble 11s 5s infinite" : ""}` : "none");

  return (
    <section ref={root} id="top" className="relative h-[100svh] min-h-[34rem] overflow-hidden text-white">
      <style>{`
        @keyframes lamp{0%{opacity:0}12%{opacity:.75}20%{opacity:.08}34%{opacity:.9}42%{opacity:.35}60%,100%{opacity:1}}
        @keyframes tremble{0%,91%,94%,96.5%,100%{opacity:1}92%{opacity:.45}95%{opacity:.7}}
        @keyframes drive{0%{transform:translateX(-60%);opacity:0}4%{opacity:1}25%{opacity:1}30%,100%{transform:translateX(230%);opacity:0}}
        @keyframes glow{0%,100%{opacity:.7}50%{opacity:1}}
        @keyframes neon{0%{opacity:.1}10%{opacity:.9}16%{opacity:.15}30%{opacity:.75}36%{opacity:.25}55%,100%{opacity:1}}
      `}</style>
      <h1 className="sr-only">{tx("hero.h1")}</h1>

      <div className="absolute left-0 top-0 z-20 flex h-16 items-center pl-[clamp(1.25rem,5vw,4rem)] text-[0.95rem] font-semibold md:h-20 md:text-base">
        <StatusLine />
      </div>

      <Stars on={ready} bright={!lights} className="hero-sky z-0 h-[74svh]" />

      {/* logo: za dachem */}
      <div className="hero-logo absolute inset-x-0 top-[17svh] z-0 mx-auto w-[min(94vw,41rem)] md:top-[11svh] lg:top-[5svh]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img("logoNight")}
          alt="Spabi Next"
          width={882}
          height={308}
          fetchPriority="high"
          className="w-full"
          style={{ opacity: lights ? 1 : 0.1, animation: lights ? "neon .9s .75s both" : "none" }}
        />
      </div>

      {/* lokal: szyna, którą można przesuwać palcem */}
      <div
        ref={rail}
        data-lenis-prevent-touch=""
        className="hero-house noscroll absolute inset-x-0 bottom-[min(3.6rem,8svh)] z-10 touch-pan-x touch-pan-y overflow-x-auto overflow-y-hidden overscroll-x-none pt-[26svh] lg:bottom-[min(0px,calc(100svh-42.7vw-5svh-14rem))]"
      >
        <button
          type="button"
          aria-label={tx("hero.lights")}
          aria-pressed={lights}
          onClick={() => ready && setLights((v) => !v)}
          className="relative block cursor-pointer focus-visible:outline-offset-[-6px]"
          style={{ width: "max(100vw, min(84svh, 1500px), 600px)", aspectRatio: "1600 / 683" }}
        >
          {/* zdjęcie wystaje w lewo poza szynę (tam nie da się dojechać), a w prawo kończy się równo z nią */}
          <span className="absolute inset-y-0 -left-[1.6%] right-0 block">
            {/* łuna za dachem: rysuje się raz, zmienia się tylko jej przezroczystość */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 transition-opacity duration-[1400ms]" style={{ opacity: lights ? 1 : 0.25 }}>
              <span className="absolute inset-x-0 -top-[30%] bottom-[30%] bg-[radial-gradient(ellipse_44%_50%_at_57%_50%,color-mix(in_srgb,var(--color-red)_62%,transparent),color-mix(in_srgb,var(--color-red)_26%,transparent)_45%,color-mix(in_srgb,var(--color-red)_7%,transparent)_72%,transparent_92%)]" style={{ animation: lights ? "glow 8s 2s ease-in-out infinite" : "none" }} />
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img("facadeOff")} alt="" className="absolute inset-0 h-full w-full" draggable={false} fetchPriority="high" />
            {PANES.map(([a, b], i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={img("facade")}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full"
                style={{
                  clipPath: `inset(0 ${100 - b - 0.05}% 0 ${a}%)`,
                  opacity: lights ? 1 : 0,
                  animation: flicker(i),
                  transition: `opacity .12s ${lights ? 0 : i * 0.05}s`,
                }}
              />
            ))}
          </span>
        </button>
      </div>
      {/* co kilkanaście sekund ulicą przejeżdża samochód: światła omiatają werandę */}
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[9svh] left-0 z-[10] h-[26svh] w-[70vw] mix-blend-screen md:w-[44vw]" style={{ background: "radial-gradient(ellipse 50% 42% at 50% 62%, rgb(255 226 170 / .5), rgb(255 190 110 / .16) 55%, transparent 72%)", opacity: 0, animation: ready ? "drive 15s 7s linear infinite" : "none" }} />
      {/* ulica gaśnie w czerń, na niej leżą przyciski */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[11] h-[27svh] bg-gradient-to-t from-night from-[30%] via-night/70 via-[56%] to-transparent lg:h-[30svh] lg:from-0% lg:via-50%" />
      <div className="absolute inset-x-0 bottom-[calc(5.9rem+env(safe-area-inset-bottom))] z-20 mx-auto w-[min(calc(100vw-2.5rem),30rem)] [perspective:700px] md:bottom-[7rem]">
        <Banner on={ready} className="w-full" />
      </div>
      <div
        className="absolute inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex w-[min(calc(100vw-2.5rem),30rem)] gap-2.5 md:bottom-10"
        style={{ opacity: ready ? 1 : 0, transform: ready ? "none" : "translateY(60px)", transition: "opacity .5s 1s, transform .9s 1s cubic-bezier(.16,1,.3,1)" }}
      >
        {show("menu") && (
          <button type="button" onClick={(e) => act("menu", e.currentTarget)} className="btn bitten min-h-[3.6rem] flex-[1.5] text-[1.1rem]">
            {tx("hero.menu")} <Next className="nudge" />
          </button>
        )}
        <a href={tel} className="btn bitten min-h-[3.6rem] flex-1 text-[1.1rem]" style={{ "--btn": "#fff", "--btn-ink": "var(--color-ink)" } as React.CSSProperties}>
          {tx("hero.call")}
        </a>
      </div>
    </section>
  );
}
