"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";
import { chomp, eat, PIZZA_BITES, type Bite } from "@/lib/bite";
import { ScrollTrigger } from "@/lib/gsap";
import { registerLenis } from "@/lib/smoothScroll";
import { useSite } from "@/lib/MenuProvider";

/**
 * SCENA: ekran ładowania i przejście „Głodny…?".
 *
 * Ładowanie: pizza znika kęs po kęsie (tyle kęsów, ile strony już się wczytało),
 * a na końcu ktoś zjada cały ekran i pod spodem zapalają się światła werandy.
 * Przejście: sos rozlewa się od dotkniętego przycisku, pada słowo „Głodny…?",
 * strona skacze pod spodem i ekran znowu zostaje zjedzony.
 * Jedno płótno 2D, jedna pętla rAF, zero wideo.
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

type Crumb = { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number };
const CRUMBS = ["#c98a3c", "#8a4b1c", "#e8b866", "#d5121e", "#fff6e8", "#3f7d3a"];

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
  const { tx, img } = useSite();
  const pathname = usePathname();
  const panel = pathname?.startsWith("/admin") || pathname?.startsWith("/strx");
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(true);
  const [mode, setMode] = useState<"load" | "jump">("load");
  const [word, setWord] = useState<"hungry" | "ready">("hungry");
  const [say, setSay] = useState<string | null>(null);

  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useRef<HTMLDivElement>(null);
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

  /** Ekran zjadany kęsami. `under` maluje to, co jest zjadane. */
  const eatScreen = useCallback(async (under: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const cv = canvas.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const w = cv.width;
    const h = cv.height;
    const m = Math.max(w, h);
    // kolejne kęsy: z prawej, z dołu, z góry, na końcu środek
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
    await new Promise<void>((done) => {
      const t0 = performance.now();
      const frame = (now: number) => {
        const t = now - t0;
        const live = seq.map((b, i) => ({ b, k: i * step > t ? 0 : chomp((t - i * step) / 150) })).filter((x) => x.k > 0);
        while (fired < live.length - 1) {
          fired++;
          const b = seq[fired];
          for (let i = 0; i < 9; i++) {
            const an = b.a + (Math.random() - 0.5) * 2.4;
            crumbs.push({
              x: b.x + Math.cos(an) * b.r, y: b.y + Math.sin(an) * b.r,
              vx: (Math.random() - 0.5) * m * 0.0006, vy: -Math.random() * m * 0.0007,
              r: m * (0.003 + Math.random() * 0.006), c: CRUMBS[i % CRUMBS.length], life: 1,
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
          p.x += p.vx * 16;
          p.y += p.vy * 16;
          p.vy += m * 0.0000028 * 16;
          c.fillStyle = p.c;
          c.beginPath();
          c.arc(p.x, p.y, p.r, 0, 7);
          c.fill();
        }
        if (t < seq.length * step + 420) requestAnimationFrame(frame);
        else done();
      };
      requestAnimationFrame(frame);
    });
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
      const loaded = new Promise<void>((r) => {
        const cap = setTimeout(r, 6000);
        const ok = () => void (document.fonts?.ready ?? Promise.resolve()).then(() => { clearTimeout(cap); r(); });
        if (document.readyState === "complete") ok();
        else window.addEventListener("load", ok, { once: true });
      });
      const cv = canvas.current;
      const c = cv?.getContext("2d");
      if (!cv || !c || reduced()) {
        await loaded;
        finish();
        if (!dead) setShown(false);
        clearTimeout(safety);
        return;
      }
      fit();
      const pizza = new Image();
      pizza.src = img("pizza1");
      await Promise.race([pizza.decode().catch(() => {}), wait(1800)]);
      if (dead) return;

      const pink = getComputedStyle(document.documentElement).getPropertyValue("--color-pink").trim() || "#ffcfc7";
      const W = cv.width;
      const H = cv.height;
      const R = Math.min(W * 0.31, H * 0.2);
      const cx = W / 2;
      const cy = H * 0.42;
      const plate = document.createElement("canvas");
      plate.width = plate.height = Math.ceil(R * 2.1);
      const pc = plate.getContext("2d")!;
      const has = pizza.naturalWidth > 0;
      const born: number[] = [];
      const crumbs: Crumb[] = [];
      let spin = 0;

      const paint = (g: CanvasRenderingContext2D, w: number, h: number) => {
        const now = performance.now();
        g.fillStyle = pink;
        g.fillRect(-20, -20, w + 40, h + 40);
        if (!has) return;
        const s = plate.width;
        pc.clearRect(0, 0, s, s);
        pc.drawImage(pizza, s / 2 - R, s / 2 - R, R * 2, R * 2);
        eat(pc, born.map((t, i) => {
          const b = PIZZA_BITES[i];
          return { b: { x: s / 2 + b.x * R, y: s / 2 + b.y * R, r: b.r * R, a: b.a }, k: chomp((now - t) / 170) };
        }));
        const last = born.length ? now - born[born.length - 1] : 999;
        const kick = Math.max(0, 1 - last / 160);
        g.save();
        g.translate(cx + kick * R * 0.05, cy);
        g.rotate(spin);
        g.scale(1 - kick * 0.05, 1 - kick * 0.05);
        g.drawImage(plate, -s / 2, -s / 2);
        g.restore();
        for (const p of crumbs) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += R * 0.0022;
          p.life -= 0.012;
          if (p.life <= 0) continue;
          g.globalAlpha = Math.min(1, p.life * 2);
          g.fillStyle = p.c;
          g.beginPath();
          g.arc(p.x, p.y, p.r, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
      };

      let run = true;
      const loop = () => {
        if (!run || dead) return;
        spin += 0.0016;
        paint(c, W, H);
        requestAnimationFrame(loop);
      };
      loop();
      if (cover.current) cover.current.style.background = "transparent";

      const bite = () => {
        const b = PIZZA_BITES[born.length];
        if (!b) return;
        born.push(performance.now());
        const co = Math.cos(spin);
        const si = Math.sin(spin);
        for (let i = 0; i < 10; i++) {
          const an = b.a + (Math.random() - 0.5) * 2;
          const lx = (b.x + Math.cos(an) * b.r * 0.9) * R;
          const ly = (b.y + Math.sin(an) * b.r * 0.9) * R;
          crumbs.push({
            x: cx + lx * co - ly * si, y: cy + lx * si + ly * co,
            vx: (Math.random() - 0.5) * R * 0.03, vy: -Math.random() * R * 0.035,
            r: R * (0.012 + Math.random() * 0.026), c: CRUMBS[i % CRUMBS.length], life: 1,
          });
        }
      };

      // druga wizyta w tej samej sesji: pizza jest już napoczęta
      let seen = false;
      try {
        seen = sessionStorage.getItem("spabi-seen") === "1";
        sessionStorage.setItem("spabi-seen", "1");
      } catch { /* tryb prywatny */ }
      if (seen) for (let i = 0; i < 4; i++) born.push(-1000);

      let done = false;
      void loaded.then(() => { done = true; });
      await wait(seen ? 80 : 280);
      while (born.length < PIZZA_BITES.length && !dead) {
        bite();
        // trzy ostatnie kęsy czekają, aż strona naprawdę się wczyta
        if (born.length === 5 && !done) await loaded;
        await wait(born.length === PIZZA_BITES.length ? 220 : 160);
      }
      if (dead) return;
      setWord("ready");
      await wait(seen ? 140 : 340);
      if (wordRef.current) wordRef.current.style.opacity = "0";
      run = false;
      finish();
      await eatScreen(paint);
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
      const red = getComputedStyle(document.documentElement).getPropertyValue("--color-red").trim() || "#d5121e";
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
      const paint = (g: CanvasRenderingContext2D, w: number, h: number) => {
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
      await wait(say === "" ? 120 : 460);
      if (wordRef.current) wordRef.current.style.opacity = "0";
      if (cover.current) cover.current.style.background = "transparent";
      await eatScreen(paint);
      setShown(false);
      busy.current = false;
    },
    [eatScreen]
  );

  return (
    <Ctx.Provider value={{ ready, go, glide, lock }}>
      {children}
      {shown && !panel && (
        <div
          ref={cover}
          className="fixed inset-0 z-[100] touch-none overflow-hidden will-change-transform"
          style={{ background: mode === "load" ? "var(--color-pink)" : "transparent" }}
          role="status"
          aria-label={tx("loader.hungry")}
        >
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
          <p
            ref={wordRef}
            className="big pointer-events-none absolute inset-x-0 text-center text-[clamp(2.5rem,12vw,8rem)] transition-opacity duration-150"
            style={
              mode === "load"
                ? { top: "68%", color: "var(--color-red)" }
                : { top: "50%", transform: "translateY(-50%)", color: "var(--color-pink)", opacity: 0 }
            }
          >
            <Stretch key={word + mode} text={mode === "jump" && say !== null ? say : tx(word === "hungry" ? "loader.hungry" : "loader.ready")} />
          </p>
        </div>
      )}
    </Ctx.Provider>
  );
}

/** Napis, który przy wejściu rozciąga się jak ser. */
function Stretch({ text }: { text: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <span
      className="inline-block whitespace-nowrap"
      style={{ fontStretch: on ? "104%" : "50%", transition: "font-stretch .7s cubic-bezier(.2,1.6,.4,1)" }}
    >
      {text}
    </span>
  );
}
