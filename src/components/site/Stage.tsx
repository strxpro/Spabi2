"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { preload } from "react-dom";
import type Lenis from "lenis";
import { DEFAULT_IMAGES } from "@/content/model";
import { ScrollTrigger } from "@/lib/gsap";
import { registerLenis } from "@/lib/smoothScroll";
import { useSite } from "@/lib/MenuProvider";

/**
 * SCENA: ekran ładowania i przejście „Głodny…?".
 *
 * Ładowanie: kawałki pizzy znikają z talerza, dopóki strona się wczytuje. To czysty HTML i CSS z serwera,
 * więc rusza razem z pierwszym obrazem, zanim przyjdzie JavaScript, i nie szarpie, gdy telefon jest zajęty.
 * Na końcu ktoś zjada cały ekran od dołu, trzema kęsami, a pod spodem zapalają się światła werandy.
 * Przejście: sos rozlewa się od dotkniętego przycisku, pada słowo „Głodny…?",
 * strona skacze pod spodem i ekran znowu zostaje zjedzony.
 * Cały ruch to transform i przezroczystość: robi go karta graficzna, a nie wątek, który ładuje stronę.
 */

type StageCtx = {
  /** false dopóki trwa ładowanie */
  ready: boolean;
  /** przejście do sekcji (#id) z kurtyną; punkt = skąd rozlewa się sos, say = słowo (domyślnie „Głodny…?", "" = bez słowa) */
  go: (hash: string, from?: { x: number; y: number }, say?: string) => void;
  /** płynne przewinięcie bez kurtyny */
  glide: (hash: string) => void;
  lock: (on: boolean) => void;
};
const Ctx = createContext<StageCtx>({ ready: true, go: () => {}, glide: () => {}, lock: () => {} });
export const useStage = () => useContext(Ctx);

const CRUMBS = ["#c98a3c", "#8a4b1c", "#e8b866", "#d5121e", "#fff6e8", "#3f7d3a"];
/** Kęsy na dolnym brzegu arkusza: [środek, promień] w % szerokości ekranu. */
const BITES: [number, number][] = [[9, 15], [35, 17], [63, 16], [90, 15]];
const LIGHT = "/img/pizza-load.webp";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const top = (hash: string) => {
  const el = hash === "#top" ? document.body : document.querySelector<HTMLElement>(hash);
  if (!el) return null;
  // kategoria w menu zatrzymuje się pod przyklejonym paskiem
  const m = el === document.body ? 0 : parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - m);
};

export default function Stage({ children }: { children: React.ReactNode }) {
  const { tx, img, locale } = useSite();
  const pathname = usePathname();
  const panel = pathname?.startsWith("/admin") || pathname?.startsWith("/strx");
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(true);
  const [mode, setMode] = useState<"load" | "jump">("load");
  const [word, setWord] = useState<"hungry" | "ready">("hungry");
  const [say, setSay] = useState<string | null>(null);

  const sheet = useRef<HTMLDivElement>(null);
  const pie = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLParagraphElement>(null);
  const bits = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const busy = useRef(true);

  /* ── płynne przewijanie ── */
  useEffect(() => {
    if (panel) return;
    let dead = false;
    let tick: ((t: number) => void) | null = null;
    let ro: ResizeObserver | null = null;
    let timer: ReturnType<typeof setTimeout>;
    (async () => {
      const [{ default: LenisLib }, { gsap }] = await Promise.all([import("lenis"), import("@/lib/gsap")]);
      if (dead) return;
      const l = new LenisLib({ lerp: 0.1, smoothWheel: true });
      lenis.current = l;
      registerLenis(l);
      if (busy.current) l.stop();
      l.on("scroll", ScrollTrigger.update);
      tick = (t: number) => l.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      // menu się rozwija, zdjęcia dochodzą: po zmianie wysokości przelicz raz, z opóźnieniem
      let h = document.documentElement.scrollHeight;
      ro = new ResizeObserver(() => {
        const n = document.documentElement.scrollHeight;
        if (Math.abs(n - h) < 4) return;
        h = n;
        clearTimeout(timer);
        timer = setTimeout(() => {
          l.resize();
          ScrollTrigger.refresh();
        }, 180);
      });
      ro.observe(document.body);
    })();
    return () => {
      dead = true;
      clearTimeout(timer);
      ro?.disconnect();
      if (tick) void import("@/lib/gsap").then(({ gsap }) => gsap.ticker.remove(tick!));
      lenis.current?.destroy();
      lenis.current = null;
      registerLenis(null);
    };
  }, [panel]);

  const lock = useCallback((on: boolean) => {
    document.documentElement.classList.toggle("locked", on);
    if (on) lenis.current?.stop();
    else lenis.current?.start();
  }, []);

  useEffect(() => {
    const h = (e: Event) => lock(Boolean((e as CustomEvent).detail?.lock));
    window.addEventListener("spabi-scroll-lock", h);
    return () => window.removeEventListener("spabi-scroll-lock", h);
  }, [lock]);

  /** Ekran zjadany od dołu trzema kęsami. Animację prowadzi przeglądarka, więc zajęta strona jej nie przycina. */
  const eatScreen = useCallback(async () => {
    const el = sheet.current;
    if (!el) return;
    [...(bits.current?.children ?? [])].forEach((c, i) => {
      const n = i % 3, y = [70, 38, 6][n];
      c.animate(
        [
          { opacity: 0, transform: `translate3d(0, ${y}svh, 0) scale(.6)` },
          { opacity: 1, transform: `translate3d(${((i * 37) % 23) - 11}px, ${y - 3}svh, 0) scale(1)`, offset: 0.16 },
          { opacity: 1, transform: `translate3d(${((i * 53) % 61) - 30}px, ${y + 14}svh, 0) rotate(${i * 50}deg)`, offset: 0.62 },
          { opacity: 0, transform: `translate3d(${((i * 53) % 81) - 40}px, ${y + 44}svh, 0) rotate(${i * 95}deg)` },
        ],
        { duration: 820, delay: [20, 210, 400][n] + (i % 5) * 22, easing: "cubic-bezier(.3,.2,.7,1)", fill: "both" }
      );
    });
    const y = (v: number, r = 0) => `translate3d(0, ${v}%, 0) rotate(${r}deg)`;
    const run = el.animate(
      [
        { transform: y(0), easing: "cubic-bezier(.3,0,.1,1)" },
        { transform: y(-31, -1.1), offset: 0.17, easing: "ease-out" },
        { transform: y(-28, -0.6), offset: 0.27, easing: "cubic-bezier(.3,0,.1,1)" },
        { transform: y(-63, 1.2), offset: 0.45, easing: "ease-out" },
        { transform: y(-60, 0.6), offset: 0.56, easing: "cubic-bezier(.45,0,.4,1)" },
        { transform: "translate3d(0, calc(-100% - 26vw), 0) rotate(0deg)" },
      ],
      { duration: 860, fill: "forwards" }
    );
    // karta w tle potrafi wstrzymać animację: ekran i tak ma się odsłonić
    await Promise.race([run.finished.catch(() => {}), wait(1300)]);
  }, []);

  /* ── ŁADOWANIE ── */
  useEffect(() => {
    if (panel) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(false);
      setReady(true);
      busy.current = false;
      return;
    }
    let dead = false;
    const finish = () => {
      if (dead) return;
      busy.current = false;
      setReady(true);
      document.documentElement.classList.remove("locked");
      lenis.current?.start();
      // wejście z linku typu …/#menu: sekcja czeka już pod ekranem ładowania
      const y = /^#[\w-]+$/.test(location.hash) ? top(location.hash) : null;
      if (y) {
        if (lenis.current) lenis.current.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      }
    };
    // niezależny bezpiecznik: karta w tle ani zacięte zdjęcie nie zatrzymają strony
    const safety = setTimeout(() => {
      finish();
      if (!dead) setShown(false);
    }, 9000);

    (async () => {
      document.documentElement.classList.add("locked");
      if (location.hash) history.scrollRestoration = "manual";
      // druga wizyta w tej samej sesji trwa krócej
      let seen = false;
      try {
        seen = sessionStorage.getItem("spabi-seen") === "1";
        sessionStorage.setItem("spabi-seen", "1");
      } catch { /* tryb prywatny */ }
      // czekamy tylko na to, co widać od razu: krój pisma i zdjęcia z pierwszego ekranu
      const first = [...document.querySelectorAll<HTMLImageElement>("#top img")].map((im) => im.decode().catch(() => {}));
      await Promise.race([Promise.all([document.fonts?.ready, ...first]), wait(5200)]);
      const calm = reduced();
      if (!calm) await wait(Math.max(0, (seen ? 650 : 1750) - performance.now()));
      if (dead) return;
      setWord("ready");
      if (!calm) {
        // ostatni kęs: to, co zostało na talerzu, znika naraz
        pie.current?.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.09) rotate(6deg)", opacity: 1, offset: 0.35 }, { transform: "scale(.2) rotate(-30deg)", opacity: 0 }], { duration: 340, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
        await wait(seen ? 340 : 520);
      }
      if (dead) return;
      finish();
      if (!calm) await eatScreen();
      clearTimeout(safety);
      if (!dead) setShown(false);
    })();
    return () => {
      dead = true;
      clearTimeout(safety);
      document.documentElement.classList.remove("locked");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel]);

  const glide = useCallback((hash: string) => {
    const y = top(hash);
    if (y === null) return;
    if (lenis.current && !reduced()) lenis.current.scrollTo(y, { duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: y });
  }, []);

  /* ── PRZEJŚCIE „GŁODNY…?" ── */
  const go = useCallback(
    async (hash: string, from?: { x: number; y: number }, say?: string) => {
      if (busy.current) return;
      const y0 = top(hash);
      if (y0 === null) return;
      const jump = () => {
        const y = top(hash) ?? y0;
        if (lenis.current) lenis.current.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      };
      if (reduced()) return jump();
      busy.current = true;
      setMode("jump");
      setWord("hungry");
      setSay(say ?? null);
      setShown(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const el = sheet.current;
      if (!el) {
        busy.current = false;
        setShown(false);
        return jump();
      }
      const ox = from?.x ?? window.innerWidth / 2;
      const oy = from?.y ?? window.innerHeight;
      const far = Math.hypot(Math.max(ox, window.innerWidth - ox), Math.max(oy, window.innerHeight - oy)) + 20;
      const spill = el.animate([{ clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(${far}px at ${ox}px ${oy}px)` }], { duration: 400, easing: "cubic-bezier(.5,0,.2,1)", fill: "both" });
      el.style.visibility = "visible";
      await Promise.race([spill.finished.catch(() => {}), wait(900)]);
      el.style.clipPath = "none";
      spill.cancel();
      if (wordRef.current) wordRef.current.style.opacity = "1";
      jump();
      ScrollTrigger.refresh();
      jump();
      await wait(say === "" ? 120 : 460);
      if (wordRef.current) wordRef.current.style.opacity = "0";
      await eatScreen();
      setShown(false);
      busy.current = false;
    },
    [eatScreen]
  );

  const light = img("pizza1") === DEFAULT_IMAGES.pizza1 ? LIGHT : img("pizza1");
  if (!panel) {
    // pizza i krój napisów jadą przed całą resztą: ekran ładowania jest gotowy od pierwszej klatki
    preload(light, { as: "image", fetchPriority: "high" });
    preload("/fonts/anybody-latin.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
    if (locale === "pl") preload("/fonts/anybody-latin-ext.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  const load = mode === "load";

  return (
    <Ctx.Provider value={{ ready, go, glide, lock }}>
      {/* zasłona stoi w HTML przed stroną: inaczej przez chwilę widać ciemny lokal, zanim przyjdzie reszta pliku */}
      {shown && !panel && (
        <div className={`${load ? "stage-bail" : ""} fixed inset-0 z-[100] touch-none overflow-hidden`} role="status" aria-label={tx("loader.hungry")}>
          <div key={mode} ref={sheet} className="absolute inset-0 will-change-transform" style={{ color: load ? "var(--color-pink)" : "var(--color-red)", visibility: load ? undefined : "hidden" }}>
            {/* arkusz jest trochę szerszy niż ekran, bo przy kęsach lekko się przechyla */}
            <div className="absolute -inset-x-[6vw] -top-[12vw] bottom-0 bg-current" />
            <Jaws />
            {load && (
              <div ref={pie} className="absolute left-1/2 top-[42%] aspect-square w-[min(62vw,40svh)] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
                <div className="stage-spin absolute inset-0">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className="stage-cut absolute inset-0" style={{ clipPath: wedge(i), "--i": i, "--x": `${(Math.cos((i + 0.5) * STEP) * 11).toFixed(1)}%`, "--y": `${(Math.sin((i + 0.5) * STEP) * 11).toFixed(1)}%`, backgroundImage: `url("${light}"), radial-gradient(closest-side, #f3d9a6 0 34%, #cf3a22 60%, #c0392b 80%, #c98a3c 82%, #a8662a 97%, transparent 98%)` } as React.CSSProperties} />
                  ))}
                </div>
              </div>
            )}
            <p
              ref={wordRef}
              className="big pointer-events-none absolute inset-x-0 text-center text-[clamp(2.5rem,12vw,8rem)] transition-opacity duration-150"
              style={load ? { top: "68%", color: "var(--color-red)" } : { top: "50%", transform: "translateY(-50%)", color: "var(--color-pink)", opacity: 0 }}
            >
              <span key={word + mode} className="stage-word inline-block whitespace-nowrap" style={{ fontStretch: "104%" }}>
                {mode === "jump" && say !== null ? say : tx(word === "hungry" ? "loader.hungry" : "loader.ready")}
              </span>
            </p>
          </div>
          <div ref={bits} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {Array.from({ length: 21 }, (_, i) => (
              <span key={i} className="absolute top-0 opacity-0" style={{ left: `${4 + ((i * 47) % 92)}%`, width: 5 + ((i * 7) % 9), height: 5 + ((i * 5) % 8), background: CRUMBS[i % CRUMBS.length], borderRadius: i % 3 ? "45% 55% 50% 50%" : "2px" }} />
            ))}
          </div>
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}

const STEP = Math.PI / 4;
/** Ósma część koła jako wycinek: szerszy niż pizza, żeby skórka nie była przycięta. */
const wedge = (i: number) => {
  const p = [i, i + 0.5, i + 1].map((k) => `${(50 + Math.cos(k * STEP) * 76).toFixed(1)}% ${(50 + Math.sin(k * STEP) * 76).toFixed(1)}%`);
  return `polygon(50% 50%, ${p.join(", ")})`;
};

/** Dolny brzeg arkusza: cztery kęsy ze śladami zębów. Rysuje się raz i jedzie razem z arkuszem. */
function Jaws() {
  return (
    <svg viewBox="0 0 100 25" className="absolute inset-x-0 top-full -mt-px block w-full overflow-visible" aria-hidden="true">
      <defs>
        <mask id="stage-bites" maskUnits="userSpaceOnUse" x="-6" y="0" width="112" height="25">
          <rect x="-6" width="112" height="25" fill="#fff" />
          {BITES.map(([x, r]) => (
            <g key={x} fill="#000">
              <circle cx={x} cy="25" r={r * 0.92} />
              {Array.from({ length: 6 }, (_, k) => {
                const a = Math.PI * (1.08 + k * 0.168);
                return <circle key={k} cx={x + Math.cos(a) * r * 0.86} cy={25 + Math.sin(a) * r * 0.86} r={r * 0.25} />;
              })}
            </g>
          ))}
        </mask>
      </defs>
      <rect x="-6" width="112" height="25" fill="currentColor" mask="url(#stage-bites)" />
    </svg>
  );
}
