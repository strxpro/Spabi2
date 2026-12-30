"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { preload } from "react-dom";
import type Lenis from "lenis";
import { DEFAULT_IMAGES } from "@/content/model";
import { chomp, eat, PIZZA_BITES, type Bite } from "@/lib/bite";
import { ScrollTrigger } from "@/lib/gsap";
import { registerLenis } from "@/lib/smoothScroll";
import { useSite } from "@/lib/MenuProvider";

/**
 * SCENA: ekran ładowania i przejście „Głodny…?".
 *
 * Ładowanie: pizza znika kęs po kęsie, a na końcu ktoś zjada cały ekran i pod spodem zapalają się światła werandy.
 * Kęsy pizzy to czysty HTML i CSS z serwera: ruszają z pierwszym obrazem, zanim przyjdzie JavaScript,
 * i nie szarpią, gdy telefon jest zajęty ładowaniem. Trzy ostatnie czekają, aż strona naprawdę jest gotowa.
 * Przejście: sos rozlewa się od dotkniętego przycisku, pada słowo „Głodny…?",
 * strona skacze pod spodem i ekran znowu zostaje zjedzony.
 * Płótno 2D pracuje tylko przy plamie sosu i zjadaniu ekranu, kiedy strona już nic innego nie robi.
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

type Crumb = { x: number; y: number; vx: number; vy: number; r: number; c: string };
type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;
const CRUMBS = ["#c98a3c", "#8a4b1c", "#e8b866", "#d5121e", "#fff6e8", "#3f7d3a"];
/** Tyle kęsów leci od razu; reszta, gdy strona jest gotowa. */
const EARLY = 5;
const LIGHT = "/img/pizza-load.webp";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
/** Chwila, w której telefon skończył bieżącą robotę: dopiero wtedy zaczyna się zjadanie ekranu. */
const quiet = (ms: number) => new Promise<void>((r) => {
  if ("requestIdleCallback" in window) window.requestIdleCallback(() => r(), { timeout: ms });
  else setTimeout(r, 60);
});
const color = (name: string, or: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || or;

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

  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const pie = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLParagraphElement>(null);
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

  /** Ekran zjadany kęsami. `under` maluje to, co jest zjadane; `first` odpala się, gdy płótno zakryło już ekran. */
  const eatScreen = useCallback(async (under: Paint, first: () => void) => {
    const cv = canvas.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const w = cv.width;
    const h = cv.height;
    const m = Math.max(w, h);
    // kolejne kęsy: z prawej, z dołu, z góry, z lewej, na końcu środek
    const seq: Bite[] = [
      { x: w * 1.02, y: h * 0.3, r: m * 0.24, a: Math.PI },
      { x: w * 0.82, y: h * 0.98, r: m * 0.27, a: -Math.PI * 0.6 },
      { x: w * 0.42, y: h * 0.02, r: m * 0.29, a: Math.PI * 0.45 },
      { x: w * 0.02, y: h * 0.66, r: m * 0.34, a: -0.2 },
      { x: w * 0.55, y: h * 0.5, r: m * 0.46, a: Math.PI },
      { x: w * 0.4, y: h * 0.5, r: m * 0.95, a: 0 },
    ];
    const step = 88;
    const crumbs: Crumb[] = [];
    let fired = -1;
    const run = new Promise<void>((done) => {
      let t = 0;
      let prev = 0;
      const frame = (now: number) => {
        // zgubiona klatka spowalnia ruch o ułamek, zamiast przeskoczyć kęs
        const dt = prev ? Math.min(34, now - prev) : 0;
        prev = now;
        t += dt;
        const live = seq.map((b, i) => ({ b, k: i * step > t ? 0 : chomp((t - i * step) / 150) })).filter((x) => x.k > 0);
        while (fired < live.length - 1) {
          fired++;
          const b = seq[fired];
          for (let i = 0; i < 9; i++) {
            const an = b.a + (Math.random() - 0.5) * 2.4;
            crumbs.push({
              x: b.x + Math.cos(an) * b.r, y: b.y + Math.sin(an) * b.r,
              vx: (Math.random() - 0.5) * m * 0.0006, vy: -Math.random() * m * 0.0007,
              r: m * (0.003 + Math.random() * 0.006), c: CRUMBS[i % CRUMBS.length],
            });
          }
        }
        c.clearRect(0, 0, w, h);
        c.save();
        // lekkie szarpnięcie przy każdym kęsie
        const j = Math.max(0, 1 - ((t % step) / step) * 1.6) * m * 0.004;
        c.translate(fired % 2 ? j : -j, 0);
        under(c, w, h);
        c.restore();
        eat(c, live);
        for (const p of crumbs) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += m * 0.0000028 * dt;
          c.fillStyle = p.c;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, 7);
          c.fill();
        }
        if (!dt) first();
        if (t < seq.length * step + 420) requestAnimationFrame(frame);
        else done();
      };
      requestAnimationFrame(frame);
    });
    // karta w tle wstrzymuje klatki: ekran i tak ma się odsłonić
    await Promise.race([run, wait(2600)]);
    c.clearRect(0, 0, w, h);
  }, []);

  const fit = () => {
    const cv = canvas.current;
    if (!cv) return 1;
    const d = Math.min(1.5, window.devicePixelRatio || 1);
    cv.width = Math.round(window.innerWidth * d);
    cv.height = Math.round(window.innerHeight * d);
    return d;
  };

  /** Przepisuje na płótno to, co zostało z pizzy: gość nie widzi, że HTML oddał pałeczkę. */
  const leftovers = (d: number): Paint => {
    const pink = color("--color-pink", "#ffcfc7");
    const box = pie.current;
    const slice = box?.querySelector("img");
    const spin = box?.querySelector(".stage-spin");
    const R = ((box?.offsetWidth ?? 0) / 2) * d;
    const plate = document.createElement("canvas");
    plate.width = plate.height = Math.ceil(R * 2.1);
    const pc = plate.getContext("2d");
    const s = plate.width;
    if (pc && slice?.naturalWidth) {
      pc.drawImage(slice, s / 2 - R, s / 2 - R, R * 2, R * 2);
      eat(pc, PIZZA_BITES.map((b) => ({ b: { x: s / 2 + b.x * R, y: s / 2 + b.y * R, r: b.r * R, a: b.a }, k: 1 })));
    }
    const at = spin ? new DOMMatrixReadOnly(getComputedStyle(spin).transform) : null;
    const turn = at ? Math.atan2(at.b, at.a) : 0;
    return (c, w, h) => {
      c.fillStyle = pink;
      c.fillRect(-20, -20, w + 40, h + 40);
      if (!R) return;
      c.save();
      c.translate(w / 2, h * 0.42);
      c.rotate(turn);
      c.drawImage(plate, -s / 2, -s / 2);
      c.restore();
    };
  };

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
      // druga wizyta w tej samej sesji: pizza jest już napoczęta (klasę .seen dostawia skrypt w zasłonie)
      const seen = document.documentElement.classList.contains("seen");
      try { sessionStorage.setItem("spabi-seen", "1"); } catch { /* tryb prywatny */ }
      // czekamy tylko na to, co widać od razu: krój pisma i zdjęcia z pierwszego ekranu
      const first = [...document.querySelectorAll<HTMLImageElement>("#top img")].map((im) => im.decode().catch(() => {}));
      await Promise.race([Promise.all([document.fonts?.ready, ...first]), wait(5200)]);
      const box = pie.current;
      if (!box || reduced()) {
        finish();
        if (!dead) setShown(false);
        clearTimeout(safety);
        return;
      }
      const fifth = box.querySelectorAll(".stage-bite")[EARLY - 1]?.getAnimations()[0];
      await Promise.race([fifth?.finished.catch(() => {}), wait(1400)]);
      if (dead) return;
      box.dataset.go = "";
      await wait((PIZZA_BITES.length - EARLY - 1) * 160 + 230);
      if (dead) return;
      setWord("ready");
      await frames();
      // cała ciężka robota (strona pod spodem rusza) dzieje się, póki na wierzchu stoi napis
      finish();
      await Promise.all([wait(seen ? 200 : 360), frames().then(() => quiet(700))]);
      if (dead) return;
      const under = leftovers(fit());
      if (wordRef.current) wordRef.current.style.opacity = "0";
      await eatScreen(under, () => {
        box.style.display = "none";
        if (cover.current) cover.current.style.background = "transparent";
      });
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
      await frames();
      const cv = canvas.current;
      const c = cv?.getContext("2d");
      if (!cv || !c) {
        busy.current = false;
        setShown(false);
        return jump();
      }
      const d = fit();
      const W = cv.width;
      const H = cv.height;
      const red = color("--color-red", "#d5121e");
      const ox = (from?.x ?? window.innerWidth / 2) * d;
      const oy = (from?.y ?? window.innerHeight) * d;
      const far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) * 1.15;
      const lumps = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2, s: 0.86 + ((i * 37) % 10) / 36 }));
      await new Promise<void>((done) => {
        const t0 = performance.now();
        const f = (now: number) => {
          const t = Math.min(1, (now - t0) / 400);
          const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          c.clearRect(0, 0, W, H);
          c.fillStyle = red;
          // plama sosu: nierówny brzeg wygładzony krzywymi
          c.beginPath();
          const pts = lumps.map(({ a, s }) => [ox + Math.cos(a) * far * e * s * 1.2, oy + Math.sin(a) * far * e * s * 1.2]);
          for (let i = 0; i <= pts.length; i++) {
            const p = pts[i % pts.length];
            const q = pts[(i + 1) % pts.length];
            const mx = (p[0] + q[0]) / 2;
            const my = (p[1] + q[1]) / 2;
            if (i === 0) c.moveTo(mx, my);
            else c.quadraticCurveTo(p[0], p[1], mx, my);
          }
          c.fill();
          if (t < 1) requestAnimationFrame(f);
          else done();
        };
        requestAnimationFrame(f);
      });
      const paint: Paint = (g, w, h) => {
        g.fillStyle = red;
        g.fillRect(-20, -20, w + 40, h + 40);
      };
      paint(c, W, H);
      // pełny kolor także pod płótnem: przy skoku o kilka ekranów telefon potrafi zgubić klatkę płótna
      if (cover.current) cover.current.style.background = red;
      if (wordRef.current) wordRef.current.style.opacity = "1";
      jump();
      ScrollTrigger.refresh();
      jump();
      await Promise.all([wait(say === "" ? 120 : 460), frames().then(() => quiet(500))]);
      if (wordRef.current) wordRef.current.style.opacity = "0";
      await eatScreen(paint, () => {
        if (cover.current) cover.current.style.background = "transparent";
      });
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
        <div
          key={mode}
          ref={cover}
          className={`${load ? "stage-bail" : ""} fixed inset-0 z-[100] touch-none overflow-hidden`}
          style={{ background: load ? "var(--color-pink)" : "transparent" }}
          role="status"
          aria-label={tx("loader.hungry")}
        >
          {load && <script dangerouslySetInnerHTML={{ __html: SEEN }} />}
          {load && <Pie box={pie} src={light} />}
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
          <p
            ref={wordRef}
            className="big pointer-events-none absolute inset-x-0 text-center text-[clamp(2.5rem,12vw,8rem)] transition-opacity duration-150"
            style={load ? { top: "68%", color: "var(--color-red)" } : { top: "50%", transform: "translateY(-50%)", color: "var(--color-pink)", opacity: 0 }}
          >
            {/* napis przy wejściu rozciąga się jak ser */}
            <span key={word} className="stage-word inline-block whitespace-nowrap">
              {mode === "jump" && say !== null ? say : tx(word === "hungry" ? "loader.hungry" : "loader.ready")}
            </span>
          </p>
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}

const SEEN = `try{sessionStorage.getItem("spabi-seen")==="1"&&document.documentElement.classList.add("seen")}catch(e){}`;

/** Obrys kęsa o promieniu 100: koło i sześć zębów po prawej, reszta to obrót. Ten sam kształt co w lib/bite. */
const ring = (x: number, y: number, r: number) => `M${(x + r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0z`;
const BITE = ring(0, 0, 84) + Array.from({ length: 6 }, (_, i) => {
  const t = ((i - 2.5) / 5) * Math.PI * 1.35;
  return ring(Math.cos(t) * 70, Math.sin(t) * 70, 31);
}).join("");
/** Stały „przypadek" 0…1: serwer i telefon muszą narysować to samo. */
const luck = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** Pizza zjadana kęs po kęsie. Kęs ma kolor tła, więc na różowym ekranie wygląda jak dziura ze śladami zębów. */
function Pie({ box, src }: { box: React.RefObject<HTMLDivElement | null>; src: string }) {
  return (
    <div ref={box} aria-hidden="true" className="stage-pie absolute left-1/2 top-[42%] aspect-square w-[calc(var(--R)*2)] -translate-x-1/2 -translate-y-1/2 text-pink">
      <div className="stage-spin absolute inset-0">
        <div className="stage-kick absolute inset-0">
          <div className="stage-kick-late absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" draggable={false} fetchPriority="high" className="absolute inset-0 h-full w-full" />
            {PIZZA_BITES.map((b, i) => (
              <svg
                key={i}
                viewBox="-101 -101 202 202"
                className={`stage-bite ${i < EARLY ? "" : "stage-late"} absolute`}
                style={{ left: `${(50 + b.x * 50 - b.r * 50.5).toFixed(2)}%`, top: `${(50 + b.y * 50 - b.r * 50.5).toFixed(2)}%`, width: `${(b.r * 101).toFixed(2)}%`, "--i": i < EARLY ? i : i - EARLY } as React.CSSProperties}
              >
                <path d={BITE} fill="currentColor" transform={`rotate(${((b.a * 180) / Math.PI).toFixed(1)})`} />
              </svg>
            ))}
          </div>
        </div>
        {PIZZA_BITES.flatMap((b, i) =>
          Array.from({ length: 9 }, (_, k) => {
            const n = i * 9 + k;
            const an = b.a + (luck(n) - 0.5) * 2;
            const size = (1.2 + luck(n + 90) * 2.6).toFixed(2);
            return (
              <span
                key={n}
                className={`stage-crumb ${i < EARLY ? "" : "stage-late"} absolute rounded-full`}
                style={{
                  left: `${(50 + (b.x + Math.cos(an) * b.r * 0.9) * 50).toFixed(1)}%`, top: `${(50 + (b.y + Math.sin(an) * b.r * 0.9) * 50).toFixed(1)}%`,
                  width: `${size}%`, height: `${size}%`, background: CRUMBS[k % CRUMBS.length],
                  "--i": i < EARLY ? i : i - EARLY, "--vx": ((luck(n + 200) - 0.5) * 1.8).toFixed(2), "--vy": (-luck(n + 300) * 2.1).toFixed(2),
                } as React.CSSProperties}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
