"use client";

import { useEffect, useRef } from "react";
import BitePizza from "./BitePizza";

/**
 * PIZZA SUWAKA GŁODU: leży na talerzu i znika kęs po kęsie. Im większy głód, tym więcej śladów zębów.
 * Samo gryzienie siedzi w BitePizza, tu jest talerz, sos i okruszki, które się pod nią odsłaniają.
 */
export const LEVEL_BITES = [1, 2, 4, 6, 8];
const CRUMBS = ["#b9742f", "#e9c27a", "#d5121e", "#fff3dc", "#8a4a1c", "#e9c27a", "#3f7d3a", "#b9742f"];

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
  const stains = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = stains.current;
    if (cv) mess(cv, Math.min(700, Math.round((cv.clientWidth || 300) * Math.min(2, window.devicePixelRatio || 1))));
  }, []);
  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/tavola/plate.webp" alt="" loading="lazy" width={420} height={420} draggable={false} className="absolute inset-0 h-full w-full" />
      <canvas ref={stains} className="absolute inset-0 h-full w-full" />
      <BitePizza src={src} eaten={LEVEL_BITES[lvl]} turn={turn} fill={0.435} crumbs={CRUMBS} />
    </div>
  );
}
