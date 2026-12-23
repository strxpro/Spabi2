"use client";

import { useEffect, useRef } from "react";
import { chomp, eat, PIZZA_BITES } from "@/lib/bite";

/** Pizza, z której znika `n` kęsów. Każda zmiana to szybkie „chaps" albo odrastanie. */
export default function PizzaBites({ src, n, turn = 0, className = "" }: { src: string; n: number; turn?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef({ k: PIZZA_BITES.map(() => 0), from: PIZZA_BITES.map(() => 0), t0: 0, rot: 0, rotFrom: 0, img: null as HTMLImageElement | null, raf: 0 });

  useEffect(() => {
    const s = st.current;
    const im = new Image();
    im.src = src;
    let dead = false;
    void im.decode().catch(() => {}).then(() => {
      if (dead) return;
      s.img = im;
      draw(ref.current, s);
    });
    return () => { dead = true; };
  }, [src]);

  useEffect(() => {
    const s = st.current;
    cancelAnimationFrame(s.raf);
    s.from = [...s.k];
    s.rotFrom = s.rot;
    s.t0 = performance.now();
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = (now: number) => {
      const t = now - s.t0;
      let busy = false;
      let order = 0;
      for (let i = 0; i < PIZZA_BITES.length; i++) {
        const goal = i < n ? 1 : 0;
        if (s.from[i] === goal) { s.k[i] = goal; continue; }
        const x = quick ? 1 : Math.min(1, Math.max(0, (t - order * 90) / 190));
        order++;
        s.k[i] = goal ? chomp(x) * 1 : s.from[i] * (1 - x);
        if (x < 1) busy = true;
      }
      const r = quick ? 1 : Math.min(1, t / 620);
      s.rot = s.rotFrom + (turn * (Math.PI / 4) - s.rotFrom) * (1 - Math.pow(1 - r, 4));
      if (r < 1) busy = true;
      draw(ref.current, s);
      if (busy) s.raf = requestAnimationFrame(f);
    };
    s.raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(s.raf);
  }, [n, turn]);

  return <canvas ref={ref} width={900} height={900} className={className} aria-hidden="true" />;
}

function draw(cv: HTMLCanvasElement | null, s: { k: number[]; rot: number; img: HTMLImageElement | null }) {
  const c = cv?.getContext("2d");
  if (!cv || !c || !s.img?.naturalWidth) return;
  const R = 430;
  c.clearRect(0, 0, 900, 900);
  c.save();
  c.translate(450, 450);
  c.rotate(s.rot);
  c.drawImage(s.img, -R, -R, R * 2, R * 2);
  eat(c, PIZZA_BITES.map((b, i) => ({ b: { x: b.x * R, y: b.y * R, r: b.r * R, a: b.a }, k: s.k[i] })).filter((x) => x.k > 0));
  c.restore();
}
