"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PIZZA_BITES, traceBite, type Bite } from "@/lib/bite";

/**
 * PIZZA, KTÓRĄ KTOŚ GRYZIE. Zdjęcie jest raz pocięte na kęsy ze śladami zębów (te same co na ekranie ładowania),
 * a potem kęsy tylko odrywają się i wracają: sam transform i przezroczystość, nic się nie rysuje w trakcie ruchu.
 * Nowe zdjęcie albo nowy `turn` to nowa pizza: wjeżdża cała na miejsce starej i dopiero wtedy ktoś ją napoczyna.
 */
const CRUMBS = ["#c98a3c", "#8a4b1c", "#e8b866", "#d5121e", "#fff6e8", "#3f7d3a"];
const PER_BITE = 9;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Odstęp między kęsami: przy dużym skoku głodu gryzie szybciej. */
const pace = (n: number) => (n > 3 ? 85 : 150);
/** Ramka kęsa w promieniach pizzy: tyle płótna, ile trzeba. */
const frame = (b: Bite) => {
  const r = b.r * 1.03, lim = 1.02;
  const l = Math.max(-lim, b.x - r), t = Math.max(-lim, b.y - r);
  return { l, t, w: Math.min(lim, b.x + r) - l, h: Math.min(lim, b.y + r) - t };
};
const WHOLE = { l: -1.02, t: -1.02, w: 2.04, h: 2.04 };

type Props = {
  src: string;
  /** ile kęsów już zjedzono */
  eaten: number;
  /** numer pizzy; obraca też zdjęcie, żeby nie wyglądały jednakowo */
  turn?: number;
  bites?: Bite[];
  /** promień pizzy jako część szerokości ramki */
  fill?: number;
  crumbs?: string[];
  className?: string;
};
type Item = { key: string; src: string; turn: number; eaten: number };

export default function BitePizza({ src, eaten, turn = 0, bites = PIZZA_BITES, fill = 0.5, crumbs = CRUMBS, className = "" }: Props) {
  const key = `${turn}|${src}`;
  const [st, setSt] = useState(() => ({ key, eaten, top: "", list: [{ key, src, turn, eaten: 0 }] as Item[] }));
  // nowa pizza: stara zostaje na talerzu taka, jaka była, dopóki następna nie jest pocięta
  if (st.key !== key) {
    const kept = st.list.filter((d) => d.key === st.top).map((d) => (d.key === st.key ? { ...d, eaten: st.eaten } : d));
    setSt({ key, eaten, top: st.top, list: kept.some((d) => d.key === key) ? kept : [...kept, { key, src, turn, eaten: 0 }] });
  } else if (st.eaten !== eaten) setSt({ ...st, eaten });

  const cut = useCallback((k: string) => {
    setSt((s) => (s.key === k ? { ...s, top: k } : s));
    setTimeout(() => setSt((s) => ({ ...s, list: s.list.filter((d) => d.key === s.top || d.key === s.key) })), 700);
  }, []);

  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true">
      {st.list.map((d) => (
        <Deck key={d.key} item={d} eaten={d.key === key ? eaten : d.eaten} phase={d.key === st.top ? "on" : d.key === st.key ? "in" : "out"} bites={bites} fill={fill} crumbs={crumbs} onCut={cut} />
      ))}
    </div>
  );
}

function Deck({ item, eaten, phase, bites, fill, crumbs, onCut }: { item: Item; eaten: number; phase: "in" | "on" | "out"; bites: Bite[]; fill: number; crumbs: string[]; onCut: (k: string) => void }) {
  const { key, src, turn } = item;
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const bits = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const n = live ? eaten : 0;
  const [mem, setMem] = useState({ n, was: n });
  if (mem.n !== n) setMem({ n, was: mem.n });

  useEffect(() => {
    let dead = false, raf = 0;
    const layers = [...(body.current?.querySelectorAll("canvas") ?? [])];
    const im = new Image();
    im.src = src;
    void im.decode().catch(() => {}).then(() => {
      if (dead || !im.naturalWidth) return;
      const R = Math.min(400, Math.round((root.current?.clientWidth || 300) * fill * Math.min(2, window.devicePixelRatio || 1)));
      const cut = (i: number) => {
        if (dead) return;
        const cv = layers[i];
        if (!cv) return onCut(key);
        // 0 = to, co zostaje po wszystkich kęsach; dalej kęsy po kolei
        const b = bites[i - 1];
        const f = b ? frame(b) : WHOLE;
        cv.width = Math.ceil(f.w * R);
        cv.height = Math.ceil(f.h * R);
        const c = cv.getContext("2d")!;
        c.scale(cv.width / f.w / R, cv.height / f.h / R);
        c.translate(-f.l * R, -f.t * R);
        const px = (q: Bite, grow = 0): Bite => ({ x: q.x * R, y: q.y * R, r: q.r * R + grow, a: q.a });
        c.save();
        c.rotate(turn * 0.7);
        c.drawImage(im, -R, -R, R * 2, R * 2);
        c.restore();
        if (b) {
          // zakładka pod sąsiadem, inaczej między kęsami prześwitywałaby cienka linia
          c.globalCompositeOperation = "destination-in";
          c.beginPath();
          traceBite(c, px(b, 1.4));
          c.fill();
        }
        c.globalCompositeOperation = "destination-out";
        c.beginPath();
        for (const q of b ? bites.slice(0, i - 1) : bites) traceBite(c, px(q));
        c.fill();
        raf = requestAnimationFrame(() => cut(i + 1)); // jeden kęs na klatkę: nic nie staje
      };
      cut(0);
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      // Safari trzyma pamięć płótna, dopóki się go nie wyzeruje
      for (const cv of layers) cv.width = cv.height = 0;
    };
  }, [key, src, turn, bites, fill, onCut]);

  // najpierw widać całą pizzę, po chwili leci pierwszy kęs
  useEffect(() => {
    if (phase !== "on") return;
    const id = setTimeout(() => setLive(true), 420);
    return () => clearTimeout(id);
  }, [phase]);

  // przy każdym kęsie ktoś szarpie pizzę w swoją stronę, a z brzegu lecą okruszki
  const last = useRef(0);
  useEffect(() => {
    const was = last.current;
    last.current = n;
    const el = body.current;
    if (!el || n <= was || calm()) return;
    const R = (root.current?.clientWidth ?? 0) * fill;
    const pool = [...(bits.current?.children ?? [])] as HTMLElement[];
    for (let i = was; i < n; i++) {
      const b = bites[i];
      const delay = (i - was) * pace(n - was);
      const far = Math.hypot(b.x, b.y) || 1;
      const dx = (b.x / far) * R * 0.045, dy = (b.y / far) * R * 0.045;
      el.animate(
        [{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) rotate(${b.x > 0 ? 2 : -2}deg) scale(.975)`, offset: 0.28 }, { transform: `translate(${-dx * 0.35}px, ${-dy * 0.35}px)`, offset: 0.62 }, { transform: "none" }],
        { duration: 300, delay, easing: "ease-out", composite: "add" }
      );
      for (let k = 0; k < PER_BITE; k++) {
        const e = pool[(i * PER_BITE + k) % pool.length];
        const an = b.a + (Math.random() - 0.5) * 2;
        const x = (b.x + Math.cos(an) * b.r * 0.9) * R, y = (b.y + Math.sin(an) * b.r * 0.9) * R;
        const vx = (Math.random() - 0.5) * 1.9 * R, vy = -Math.random() * 2 * R;
        const at = (t: number, o: number, off: number) => ({ transform: `translate(${(x + vx * t).toFixed(1)}px, ${(y + vy * t + 3.95 * R * t * t).toFixed(1)}px)`, opacity: o, offset: off });
        e.animate([at(0, 1, 0), at(0.1, 1, 0.12), at(0.22, 1, 0.26), at(0.38, 1, 0.45), at(0.58, 0.8, 0.68), at(0.85, 0, 1)], { duration: 850, delay: delay + 70, fill: "none" });
      }
    }
  }, [n, bites, fill]);

  const pos = (f: { l: number; t: number; w: number; h: number }) => ({ left: `${50 + f.l * fill * 100}%`, top: `${50 + f.t * fill * 100}%`, width: `${f.w * fill * 100}%`, height: `${f.h * fill * 100}%` });
  return (
    <div
      ref={root}
      className="absolute inset-0"
      style={{
        opacity: phase === "on" ? 1 : 0,
        transform: phase === "in" ? "rotate(-34deg) scale(.84)" : phase === "out" ? "scale(.96)" : "none",
        transition: phase === "on" ? "opacity .45s ease-out, transform .9s cubic-bezier(.16,1,.3,1)" : "opacity .35s ease-in, transform .35s ease-in",
      }}
    >
      <div ref={body} className="absolute inset-0">
        <canvas width={0} height={0} className="absolute" style={pos(WHOLE)} />
        {bites.map((b, i) => {
          const gone = i < n;
          const far = Math.hypot(b.x, b.y) || 1;
          const wait = gone ? Math.max(0, i - mem.was) * pace(n - mem.was) : 0;
          return (
            <canvas
              key={i}
              width={0}
              height={0}
              className="absolute"
              style={{
                ...pos(frame(b)),
                opacity: gone ? 0 : 1,
                // oderwany kęs ucieka w stronę ust: na zewnątrz i lekko w górę
                transform: gone ? `translate(${((b.x / far) * 30).toFixed(1)}%, ${((b.y / far) * 30 - 8).toFixed(1)}%) rotate(${b.x > 0 ? 14 : -14}deg) scale(.55)` : "none",
                transition: gone ? `transform .26s cubic-bezier(.45,0,.75,.5) ${wait}ms, opacity .08s linear ${wait + 170}ms` : "transform .45s cubic-bezier(.16,1,.3,1), opacity .12s linear",
              }}
            />
          );
        })}
      </div>
      <div ref={bits} className="pointer-events-none absolute left-1/2 top-1/2">
        {Array.from({ length: PER_BITE * 4 }, (_, i) => {
          const s = 3 + ((i * 7) % 5) * 1.3;
          return <span key={i} className="absolute rounded-full opacity-0" style={{ width: s, height: s, background: crumbs[i % crumbs.length] }} />;
        })}
      </div>
    </div>
  );
}
