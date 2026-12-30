"use client";

import { useEffect, useRef, useState } from "react";

/**
 * PIZZA SUWAKA GŁODU: osiem prawdziwych kawałków na talerzu. Im większy głód, tym więcej ich znika.
 * Kawałki kroją się raz, w wolnych klatkach. Potem ruszają się tylko przez transform i przezroczystość,
 * więc wszystko robi karta graficzna i nic nie rysuje się w trakcie ruchu.
 * Druga talia czeka z następną pizzą, żeby jedna mogła przeniknąć w drugą.
 */
export const LEVEL_SLICES = [1, 2, 4, 6, 8];
/** Kolejność jedzenia: od góry, zgodnie z zegarem. */
const ORDER = [6, 7, 0, 1, 2, 3, 4, 5];
const STEP = Math.PI / 4;
const CRUMBS = ["#b9742f", "#e9c27a", "#d5121e", "#fff3dc", "#8a4a1c", "#e9c27a", "#3f7d3a", "#b9742f"];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ślady po jedzeniu: sos i okruszki leżą na talerzu pod pizzą i odsłaniają się same. */
function mess(cv: HTMLCanvasElement, size: number) {
  cv.width = cv.height = size;
  const c = cv.getContext("2d")!;
  const r = (i: number, k: number) => (((i + 1) * k * 0.6180339) % 1);
  for (let i = 0; i < 46; i++) {
    const a = r(i, 1) * Math.PI * 2, d = Math.sqrt(r(i, 3.7)) * size * 0.3;
    const x = size / 2 + Math.cos(a) * d, y = size / 2 + Math.sin(a) * d;
    const s = size * (0.004 + r(i, 7.3) * 0.009);
    c.globalAlpha = 0.85;
    c.fillStyle = CRUMBS[i % CRUMBS.length];
    c.beginPath();
    c.ellipse(x, y, s, s * (0.5 + r(i, 2.9) * 0.5), a, 0, 7);
    c.fill();
  }
  // plamki sosu: kilka zachodzących na siebie kropel, nie kreski
  c.fillStyle = "rgb(196 38 22 / .5)";
  for (let i = 0; i < 7; i++) {
    const a = r(i, 5.1) * Math.PI * 2, d = size * (0.06 + r(i, 2.3) * 0.2), s = size * (0.007 + r(i, 9.7) * 0.012);
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const x = size / 2 + Math.cos(a) * d + (r(i + k * 9, 3.3) - 0.5) * s * 2.6, y = size / 2 + Math.sin(a) * d + (r(i + k * 7, 6.1) - 0.5) * s * 2.6;
      c.moveTo(x + s, y);
      c.arc(x, y, s * (0.45 + r(k + i, 8.3) * 0.6), 0, 7);
    }
    c.fill();
  }
}

export default function HungerPizza({ src, lvl, turn, className = "" }: { src: string; lvl: number; turn: number; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const stains = useRef<HTMLCanvasElement>(null);
  const decks = useRef<(HTMLDivElement | null)[]>([null, null]);
  const crumbs = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(-1);
  const now = useRef({ front: -1, lvl });

  useEffect(() => {
    let dead = false, raf = 0;
    const im = new Image();
    im.src = src;
    void im.decode().catch(() => {}).then(() => {
      if (dead || !im.naturalWidth) return;
      const next = now.current.front === 0 ? 1 : 0;
      const size = Math.min(840, Math.round((root.current?.clientWidth || 320) * Math.min(2, window.devicePixelRatio || 1)));
      if (stains.current && stains.current.width !== size) mess(stains.current, size);
      const half = Math.round(size / 2), R = size * 0.435, gap = size * 0.0035;
      const layers = [...(decks.current[next]?.querySelectorAll("canvas") ?? [])];
      const cut = (i: number) => {
        if (dead) return;
        const cv = layers[i];
        if (!cv) {
          now.current.front = next;
          return setFront(next);
        }
        // każdy kawałek mieści się w swojej ćwiartce, więc płótno ma tylko ćwierć pizzy
        cv.width = cv.height = half;
        const c = cv.getContext("2d")!, mid = (i + 0.5) * STEP;
        c.translate(Math.cos(mid) > 0 ? 0 : half, Math.sin(mid) > 0 ? 0 : half);
        c.beginPath();
        const ox = Math.cos(mid) * gap * 2.6, oy = Math.sin(mid) * gap * 2.6;
        c.moveTo(ox, oy);
        c.arc(ox, oy, R * 1.05, i * STEP, (i + 1) * STEP);
        c.closePath();
        c.clip();
        c.rotate(turn * 0.7);
        c.drawImage(im, -R, -R, R * 2, R * 2);
        c.rotate(-turn * 0.7);
        // ciemniejszy ślad noża, tylko na samej pizzy
        c.globalCompositeOperation = "source-atop";
        c.beginPath();
        for (const e of [i * STEP, (i + 1) * STEP]) {
          c.moveTo(ox, oy);
          c.lineTo(ox + Math.cos(e) * R, oy + Math.sin(e) * R);
        }
        c.strokeStyle = "rgb(70 20 8 / .5)";
        c.lineWidth = gap * 1.6;
        c.stroke();
        raf = requestAnimationFrame(() => cut(i + 1)); // jeden kawałek na klatkę: nic nie staje
      };
      cut(0);
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [src, turn]);

  // talerz ugina się pod palcem, a z miejsca po kawałku lecą okruszki
  useEffect(() => {
    const m = now.current, was = m.lvl;
    m.lvl = lvl;
    if (was === lvl || m.front < 0 || calm()) return;
    plate.current?.animate([{ transform: "scale(1)" }, { transform: lvl > was ? "scale(.965)" : "scale(1.02)", offset: 0.3 }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.7,.3,1)" });
    if (lvl < was) return;
    const a = (ORDER[LEVEL_SLICES[lvl] - 1] + 0.5) * STEP;
    [...(crumbs.current?.children ?? [])].forEach((el, i) => {
      const e = el as HTMLElement;
      e.style.left = `${50 + Math.cos(a) * 24}%`;
      e.style.top = `${50 + Math.sin(a) * 24}%`;
      const t = a + (((i * 0.618) % 1) - 0.5) * 2.2, d = 30 + ((i * 37) % 44);
      const dx = Math.cos(t) * d, dy = Math.sin(t) * d;
      e.animate(
        [
          { opacity: 1, transform: "translate(-50%,-50%) scale(1)" },
          { opacity: 1, transform: `translate(${dx}px, ${dy - 16}px) rotate(${i * 70}deg)`, offset: 0.45 },
          { opacity: 0, transform: `translate(${dx * 1.25}px, ${dy + 46}px) scale(.6) rotate(${i * 130}deg)` },
        ],
        { duration: 620 + (i % 3) * 90, delay: 120, easing: "cubic-bezier(.2,.7,.5,1)", fill: "both" }
      );
    });
  }, [lvl]);

  const eaten = LEVEL_SLICES[lvl];
  return (
    <div ref={root} className={`relative aspect-square ${className}`} aria-hidden="true">
      <div ref={plate} className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/tavola/plate.webp" alt="" loading="lazy" width={420} height={420} draggable={false} className="absolute inset-0 h-full w-full" />
        <canvas ref={stains} className="absolute inset-0 h-full w-full" />
        {[0, 1].map((d) => (
          <div
            key={d}
            ref={(el) => { decks.current[d] = el; }}
            className="absolute inset-0"
            style={{ opacity: front === d ? 1 : 0, transform: front === d ? "none" : "rotate(-34deg) scale(.84)", transition: front === d ? "opacity .5s ease-out, transform .9s cubic-bezier(.16,1,.3,1)" : "opacity .4s ease-in, transform 0s .5s" }}
          >
            {ORDER.map((_, i) => {
              const nth = ORDER.indexOf(i), gone = nth < eaten, mid = (i + 0.5) * STEP;
              // kawałki odchodzą po kolei, a nie wszystkie naraz
              const wait = Math.max(0, gone ? nth - (LEVEL_SLICES[lvl - 1] ?? 0) : 0) * 80;
              return (
                <canvas
                  key={i}
                  className="absolute h-1/2 w-1/2"
                  style={{
                    left: Math.cos(mid) > 0 ? "50%" : 0,
                    top: Math.sin(mid) > 0 ? "50%" : 0,
                    opacity: gone ? 0 : 1,
                    transform: gone ? `translate(${(Math.cos(mid) * 34).toFixed(1)}%, ${(Math.sin(mid) * 34 - 6).toFixed(1)}%) scale(1.1)` : "none",
                    transition: gone ? `transform .46s cubic-bezier(.3,0,.3,1) ${wait}ms, opacity .2s linear ${wait + 230}ms` : "transform .5s cubic-bezier(.16,1,.3,1), opacity .18s linear",
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div ref={crumbs} className="pointer-events-none absolute inset-0">
        {CRUMBS.map((c, i) => <span key={i} className="absolute opacity-0" style={{ background: c, width: 5 + (i % 3) * 3, height: 4 + ((i * 2) % 3) * 3, borderRadius: i % 2 ? "40% 60% 50% 50%" : "2px" }} />)}
      </div>
    </div>
  );
}
