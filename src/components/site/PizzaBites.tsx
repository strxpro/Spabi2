"use client";

import { useEffect, useRef } from "react";
import { chomp, eat, PIZZA_BITES } from "@/lib/bite";

type State = {
  k: number[]; from: number[]; t0: number; rot: number; rotFrom: number; raf: number; src: string;
  img: HTMLImageElement | null;
  /** przenikanie: stary obraz odchodzi, nowa pizza wyłania się pod nim */
  old: HTMLCanvasElement | null; fade: number; fade0: number;
  tmp: HTMLCanvasElement | null;
};
const SIZE = 900;
const FADE = 950;

/** Pizza, z której znika `n` kęsów. Kęs to szybkie „chaps", a zmiana pizzy to miękkie przenikanie jednej w drugą. */
export default function PizzaBites({ src, n, turn = 0, className = "" }: { src: string; n: number; turn?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef<State>({ k: PIZZA_BITES.map(() => 0), from: PIZZA_BITES.map(() => 0), t0: 0, rot: 0, rotFrom: 0, raf: 0, src: "", img: null, old: null, fade: 1, fade0: 0, tmp: null });

  useEffect(() => {
    const s = st.current;
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false;
    const run = () => {
      cancelAnimationFrame(s.raf);
      s.from = [...s.k];
      s.rotFrom = s.rot;
      s.t0 = performance.now();
      const f = (now: number) => {
        const t = now - s.t0;
        let busy = false;
        let order = 0;
        for (let i = 0; i < PIZZA_BITES.length; i++) {
          const goal = i < n ? 1 : 0;
          if (s.from[i] === goal) { s.k[i] = goal; continue; }
          const x = quick ? 1 : Math.min(1, Math.max(0, (t - order * 90) / 190));
          order++;
          s.k[i] = goal ? chomp(x) : s.from[i] * (1 - x);
          if (x < 1) busy = true;
        }
        const r = quick ? 1 : Math.min(1, t / 900);
        s.rot = s.rotFrom + (turn * (Math.PI / 4) - s.rotFrom) * (1 - Math.pow(1 - r, 4));
        if (r < 1) busy = true;
        if (s.fade < 1) {
          s.fade = quick ? 1 : Math.min(1, (now - s.fade0) / FADE);
          if (s.fade < 1) busy = true;
          else s.old = null;
        }
        draw(ref.current, s);
        if (busy) s.raf = requestAnimationFrame(f);
      };
      s.raf = requestAnimationFrame(f);
    };
    if (s.src === src && s.img) {
      run();
    } else {
      const im = new Image();
      im.src = src;
      void im.decode().catch(() => {}).then(() => {
        if (dead || !im.naturalWidth) return;
        const cv = ref.current;
        if (s.img && cv) {
          s.old = document.createElement("canvas");
          s.old.width = s.old.height = SIZE;
          s.old.getContext("2d")!.drawImage(cv, 0, 0);
          s.fade = 0;
          s.fade0 = performance.now();
          // nowa pizza od razu ma właściwą liczbę kęsów i dojeżdża obrotem
          s.k = PIZZA_BITES.map((_, i) => (i < n ? 1 : 0));
          s.rot = turn * (Math.PI / 4) - 0.9;
        }
        s.img = im;
        s.src = src;
        run();
      });
    }
    return () => {
      dead = true;
      cancelAnimationFrame(s.raf);
    };
  }, [src, n, turn]);

  return <canvas ref={ref} width={SIZE} height={SIZE} className={className} aria-hidden="true" />;
}

function paint(c: CanvasRenderingContext2D, s: State) {
  const R = 430;
  c.save();
  c.translate(SIZE / 2, SIZE / 2);
  c.rotate(s.rot);
  c.drawImage(s.img!, -R, -R, R * 2, R * 2);
  eat(c, PIZZA_BITES.map((b, i) => ({ b: { x: b.x * R, y: b.y * R, r: b.r * R, a: b.a }, k: s.k[i] })).filter((x) => x.k > 0));
  c.restore();
}

function draw(cv: HTMLCanvasElement | null, s: State) {
  const c = cv?.getContext("2d");
  if (!cv || !c || !s.img?.naturalWidth) return;
  c.clearRect(0, 0, SIZE, SIZE);
  if (s.fade >= 1 || !s.old) return paint(c, s);
  if (!s.tmp) {
    s.tmp = document.createElement("canvas");
    s.tmp.width = s.tmp.height = SIZE;
  }
  const g = s.tmp.getContext("2d")!;
  g.clearRect(0, 0, SIZE, SIZE);
  paint(g, s);
  const e = s.fade * s.fade * (3 - 2 * s.fade);
  const put = (im: HTMLCanvasElement, alpha: number, k: number) => {
    c.globalAlpha = alpha;
    c.drawImage(im, (SIZE * (1 - k)) / 2, (SIZE * (1 - k)) / 2, SIZE * k, SIZE * k);
  };
  put(s.old, 1 - e, 1 - 0.14 * e);
  put(s.tmp, Math.min(1, e * 1.25), 0.82 + 0.18 * e);
  c.globalAlpha = 1;
}
