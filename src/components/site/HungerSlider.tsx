"use client";

import { useCallback, useEffect, useRef } from "react";

/** SUWAK GŁODU. Podczas przeciągania zmienia się tylko transform dwóch elementów, React rusza dopiero przy nowym poziomie. */
const STEPS = 4;

export default function HungerSlider({ value, label, text, onPick, onTouch }: { value: number; label: string; text: string; onPick: (v: number) => void; onTouch: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const hold = useRef(false);
  const last = useRef(value);

  const put = useCallback((p: number, ms: number) => {
    const t = ms ? `transform ${ms}ms cubic-bezier(.2,.9,.25,1)` : "none";
    for (const [el, x] of [[thumb.current, p * (100 / STEPS)], [fill.current, p * (100 / STEPS) - 100]] as const) {
      if (!el) continue;
      el.style.transition = t;
      el.style.transform = `translate3d(${x}%,0,0)`;
    }
  }, []);
  useEffect(() => {
    last.current = value;
    if (!hold.current) put(value, 620);
  }, [value, put]);

  const move = (e: React.PointerEvent, ms = 0) => {
    const r = track.current!.getBoundingClientRect();
    const p = Math.min(STEPS, Math.max(0, ((e.clientX - r.left) / r.width) * STEPS));
    put(p, ms);
    const v = Math.round(p);
    if (v === last.current) return;
    last.current = v;
    navigator.vibrate?.(12);
    onPick(v);
  };
  const drop = () => {
    if (!hold.current) return;
    hold.current = false;
    if (knob.current) knob.current.style.transform = "";
    put(last.current, 280);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={STEPS + 1}
      aria-valuenow={value + 1}
      aria-valuetext={text}
      className="relative h-[3.6rem] cursor-pointer touch-pan-y select-none rounded-[1rem]"
      onPointerDown={(e) => {
        if (e.button) return;
        hold.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (knob.current) knob.current.style.transform = "scale(1.13)";
        onTouch();
        move(e, 160);
      }}
      onPointerMove={(e) => hold.current && move(e)}
      onPointerUp={drop}
      onPointerCancel={drop}
      onKeyDown={(e) => {
        const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -STEPS, End: STEPS }[e.key];
        if (!d) return;
        e.preventDefault();
        onTouch();
        onPick(Math.min(STEPS, Math.max(0, value + d)));
      }}
    >
      <div ref={track} className="absolute inset-x-[1.625rem] top-1/2">
        <div className="absolute -inset-x-3 -top-1 h-2 overflow-hidden rounded-full bg-white/25">
          <div ref={fill} className="absolute inset-0 rounded-full bg-white" />
        </div>
        {Array.from({ length: STEPS + 1 }, (_, i) => <span key={i} className={`absolute -top-[3px] h-1.5 w-1.5 -translate-x-1/2 rounded-full ${i <= value ? "bg-basil/50" : "bg-white/70"}`} style={{ left: `${i * (100 / STEPS)}%` }} />)}
        <div ref={thumb} className="absolute inset-x-0 top-0 will-change-transform">
          <span ref={knob} className="absolute -left-[1.625rem] -top-[1.625rem] grid h-[3.25rem] w-[3.25rem] place-items-center rounded-full bg-white text-red shadow-[0_6px_18px_-4px_rgb(0_0_0/.45)] transition-transform duration-200 ease-[cubic-bezier(.34,1.7,.5,1)]">
            <svg viewBox="0 0 19 16" className="h-[1.35rem] w-[1.6rem]" fill="currentColor" aria-hidden="true"><path d="M0 0h4.6l5 8-5 8H0l5-8z" /><path d="M9 0h4.6l5 8-5 8H9l5-8z" /></svg>
          </span>
        </div>
      </div>
    </div>
  );
}
