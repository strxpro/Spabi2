"use client";

import { useEffect, useRef } from "react";

/**
 * NIEBO nad lokalem. Większość gwiazd stoi, co trzecia lekko mruga, co kilkanaście sekund jedna spada.
 * Jeden gwiazdozbiór układa się w kawałek pizzy. Gdy zgasną światła werandy, gwiazdy świecą mocniej.
 */

type Star = { x: number; y: number; r: number; a: number; c: string; born: number; w: number; p: number };
const TINT = ["#ffffff", "#ffffff", "#ffe6c9", "#ffd3cb"];
/** Kawałek pizzy: czubek na dole, zaokrąglony brzeg na górze, trzy plasterki salami. */
const SLICE: [number, number][] = [[0.5, 1], [0.04, 0.17], [0.27, 0.045], [0.73, 0.045], [0.96, 0.17]];
const TOP: [number, number][] = [[0.36, 0.3], [0.64, 0.36], [0.5, 0.6]];

export default function Stars({ on, bright, className = "" }: { on: boolean; bright: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const glow = useRef(bright);
  useEffect(() => { glow.current = bright; }, [bright]);

  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c || !on) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = Math.min(2, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    let stars: Star[] = [];
    const t0 = performance.now();

    const seed = () => {
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.min(230, Math.round((W * H) / 2100));
      stars = Array.from({ length: n }, (_, i) => {
        const big = i % 17 === 0;
        return {
          x: Math.random() * W,
          y: Math.pow(Math.random(), 1.25) * H,
          r: big ? 1.15 + Math.random() * 0.5 : 0.4 + Math.random() * 0.65,
          a: big ? 0.95 : 0.3 + Math.random() * 0.5,
          c: TINT[i % TINT.length],
          born: Math.random() * 1700,
          w: i % 3 === 0 ? 0.0009 + Math.random() * 0.0016 : 0,
          p: Math.random() * 7,
        };
      });
    };
    seed();

    let k = glow.current ? 1 : 0.72;
    let shot = 0;
    let next = 7000;
    let from = { x: 0, y: 0, v: 1 };
    const draw = (now: number) => {
      const t = still ? 1e6 : now - t0;
      k += ((glow.current ? 1.25 : 0.8) - k) * (still ? 1 : 0.06);
      c.clearRect(0, 0, W, H);
      for (const s of stars) {
        const e = Math.min(1, Math.max(0, (t - s.born) / 700));
        if (!e) continue;
        const tw = s.w && !still ? 0.62 + 0.38 * Math.sin(t * s.w + s.p) : 1;
        c.globalAlpha = Math.min(1, s.a * tw * e * k);
        c.fillStyle = s.c;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, 7);
        c.fill();
        if (s.r > 1.1) {
          c.globalAlpha *= 0.13;
          c.beginPath();
          c.arc(s.x, s.y, s.r * 3.4, 0, 7);
          c.fill();
        }
      }
      // gwiazdozbiór: linie rysują się po kolei, potem zostaje sam ślad
      const wide = W > 760;
      const S = wide ? Math.min(150, W * 0.095) : Math.min(82, W * 0.2);
      const cx = wide ? W * 0.845 : W * 0.82;
      const cy = wide ? H * 0.2 : H * 0.505;
      const g = Math.min(1, Math.max(0, (t - 2400) / 2200));
      if (g > 0) {
        const rot = 0.3;
        const q = SLICE.concat(TOP).map(([x, y]) => {
          const X = (x - 0.5) * S * 0.86;
          const Y = (y - 0.45) * S;
          return [cx + X * Math.cos(rot) - Y * Math.sin(rot), cy + X * Math.sin(rot) + Y * Math.cos(rot)] as const;
        });
        c.strokeStyle = "#ffe6c9";
        c.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const e = Math.min(1, Math.max(0, g * 5 - i));
          if (!e) break;
          const a = q[i];
          const b = q[(i + 1) % 5];
          c.globalAlpha = 0.3 * k;
          c.beginPath();
          c.moveTo(a[0], a[1]);
          c.lineTo(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e);
          c.stroke();
        }
        q.forEach(([x, y], i) => {
          const e = Math.min(1, Math.max(0, g * 8 - i));
          c.globalAlpha = Math.min(1, 0.95 * e * k);
          c.fillStyle = i > 4 ? "#ffb9ae" : "#fff";
          c.beginPath();
          c.arc(x, y, i > 4 ? 1.9 : 1.6, 0, 7);
          c.fill();
        });
      }
      // spadająca gwiazda
      if (!still && t > next) {
        if (!shot) {
          shot = t;
          from = { x: W * (0.15 + Math.random() * 0.5), y: H * (0.04 + Math.random() * 0.12), v: 0.7 + Math.random() * 0.5 };
        }
        const e = (t - shot) / 850;
        if (e >= 1) {
          shot = 0;
          next = t + 9000 + Math.random() * 7000;
        } else {
          const L = Math.min(W * 0.42, 380) * from.v;
          const x = from.x + L * e;
          const y = from.y + L * 0.36 * e;
          const gr = c.createLinearGradient(x - L * 0.3, y - L * 0.108, x, y);
          gr.addColorStop(0, "rgba(255,255,255,0)");
          gr.addColorStop(1, "rgba(255,255,255,.85)");
          c.globalAlpha = Math.sin(e * Math.PI);
          c.strokeStyle = gr;
          c.lineWidth = 1.3;
          c.beginPath();
          c.moveTo(x - L * 0.3, y - L * 0.108);
          c.lineTo(x, y);
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    };

    let raf = 0;
    let seen = true;
    let prev = 0;
    const loop = (now: number) => {
      raf = seen ? requestAnimationFrame(loop) : 0;
      if (now - prev < 30) return; // 30 klatek wystarczy, telefon nie grzeje
      prev = now;
      draw(now);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf && !still) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    if (still) draw(performance.now());
    else raf = requestAnimationFrame(loop);

    // pasek adresu na telefonie zmienia tylko wysokość: nie losuj wtedy nieba od nowa
    const size = () => {
      if (cv.clientWidth === W) return;
      seed();
      if (still) draw(performance.now());
    };
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", size);
    };
  }, [on]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 w-full ${className}`} />;
}
