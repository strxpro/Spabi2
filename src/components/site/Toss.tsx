"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * SKŁADNIKI W LOCIE: leżą tylko w przejściach kolorów, gdzie nie ma tekstu.
 * Każdy ma swoją głębię: bliższe (większe) suną szybciej, dalsze wolniej, i obracają się z przewijaniem.
 */
const I = "/img/tavola/";
type Bit = [src: string, x: number, y: number, size: number, depth: number, spin: number];
const SETS: Record<string, Bit[]> = {
  red: [
    ["tomato", 84, 30, 5.6, 1.5, 70], ["basil", 9, 46, 3.8, 1, -120], ["chili", 60, 66, 3.2, 0.6, 150], ["olive", 27, 78, 2.1, 0.45, 90],
  ],
  dough: [
    ["tomato-cut", 7, 34, 5.4, 1.5, -80], ["mozzarella", 80, 22, 4.4, 1.1, 60], ["sprig", 88, 64, 4.2, 0.8, -140], ["olive", 44, 40, 2.4, 0.5, 120], ["mushroom", 24, 74, 3, 0.6, 90],
  ],
  basil: [
    ["sprig", 82, 34, 5.4, 1.5, 100], ["mushroom", 10, 46, 4.6, 1.1, -70], ["basil", 54, 62, 2.6, 0.5, 170],
  ],
  night: [
    ["salami", 85, 26, 4.8, 1.4, -110], ["chili", 12, 40, 4.4, 1, 130], ["basil", 66, 54, 2.8, 0.6, -90], ["tomato", 36, 66, 2.4, 0.45, 60],
  ],
};

export default function Toss({ tone }: { tone: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      let rest: ReturnType<typeof setTimeout>;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // prędkość przewijania 0–1: składniki rozciągają się w locie i miękko wracają
        const pull = { v: 0 };
        const sv = gsap.quickTo(pull, "v", { duration: 0.45, ease: "power3", onUpdate: () => root.current?.style.setProperty("--sv", pull.v.toFixed(3)) });
        ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (t) => {
            sv(Math.min(1, Math.abs(t.getVelocity()) / 3200));
            clearTimeout(rest);
            rest = setTimeout(() => sv(0), 90);
          },
        });
        gsap.utils.toArray<HTMLElement>(".bit", root.current).forEach((el) => {
          const d = Number(el.dataset.d);
          gsap.fromTo(
            el,
            { y: 130 * d, rotate: -Number(el.dataset.s) / 2 },
            { y: -170 * d, rotate: Number(el.dataset.s) / 2, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.4 + d * 0.5 } }
          );
        });
      });
    },
    { scope: root }
  );
  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {(SETS[tone] ?? []).map(([src, x, y, size, d, s], i) => (
        <span key={i} className="bit absolute block will-change-transform" data-d={d} data-s={s} style={{ left: `${x}%`, top: `${y}%`, width: `calc(${size}rem * var(--bit, 1))`, marginLeft: `calc(${-size / 2}rem * var(--bit, 1))` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${I}${src}.webp`} alt="" loading="lazy" width={220} height={220} className="bob w-full" style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${5 + d * 2}s`, filter: `drop-shadow(0 ${Math.round(4 + d * 5)}px ${Math.round(4 + d * 6)}px rgb(50 6 8 / .3))${d < 0.55 ? " blur(1px)" : ""}` }} />
        </span>
      ))}
    </div>
  );
}
