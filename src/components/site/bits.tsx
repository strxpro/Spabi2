"use client";

import { useEffect, useRef, useState } from "react";
import { useMenu, useSite } from "@/lib/MenuProvider";
import { useReservation } from "@/lib/ReservationProvider";
import { hhmm, openStatus, OPENING, romeParts, type OpenStatus } from "@/lib/openingHours";
import { useStage } from "./Stage";
import type { ButtonAction } from "@/content/model";

/** » z logo Spabi»Next. Jedyny znak „dalej" na stronie. */
export function Next({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 19 16" className={`next ${className}`} aria-hidden="true" fill="currentColor">
      <path d="M0 0h4.6l5 8-5 8H0l5-8z" />
      <path d="M9 0h4.6l5 8-5 8H9l5-8z" />
    </svg>
  );
}

/** Kęs na granicy sekcji: nowa sekcja jest nadgryziona i widać poprzednią. */
export function EdgeBite({ color, at = "72%", size = "clamp(7rem, 24vw, 17rem)" }: { color: string; at?: string; size?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        // dwa „chapsy", nie płynne powiększenie
        setTimeout(() => setN(1), 120);
        setTimeout(() => setN(2), 430);
      },
      { rootMargin: "0px 0px -22% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const teeth = Array.from({ length: 5 }, (_, i) => {
    const t = Math.PI / 2 + ((i - 2) / 4) * Math.PI * 0.8;
    return { x: 100 + Math.cos(t) * 66, y: -14 + Math.sin(t) * 66 };
  });
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute top-[-1px] z-[1] overflow-hidden"
      style={{ left: at, width: size, transform: "translateX(-50%)", aspectRatio: "200 / 88" }}
    >
      <svg viewBox="0 0 200 88" className="block w-full" fill={color}>
        <g
          style={{
            transform: `scale(${[0, 0.58, 1][n]})`,
            transformOrigin: n < 2 ? "128px 0px" : "100px 0px",
            transition: "transform .24s var(--ease-chomp)",
          }}
        >
          <circle cx="100" cy="-16" r="74" />
          {teeth.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="32" />
          ))}
        </g>
      </svg>
    </div>
  );
}

/**
 * Tytuł, którego litery rozciągają się, gdy wchodzi na ekran.
 * Rozmiar dopasowuje się do najdłuższego słowa: „Speisekarte" mieści się na telefonie tak samo jak „Menù",
 * także wtedy, gdy właściciel wpisze w panelu coś dłuższego.
 */
export function Pull({ text, size, bite, className = "", as: As = "h2", from = 56, to = 100 }: { text: string; size: string; /** kęs doklejony do ostatniej litery */ bite?: React.ReactNode; className?: string; as?: "h1" | "h2" | "h3" | "p"; from?: number; to?: number }) {
  const longest = Math.max(4, ...text.split(/[\s-]+/).map((w) => w.length));
  const fit = 88 / (longest * 0.0074 * to);
  const ref = useRef<HTMLHeadingElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <As ref={ref} className={`big ${className}`} style={{ fontSize: `min(${size}, ${fit.toFixed(2)}vw, 27svh)`, fontStretch: `${on ? to : from}%`, transition: "font-stretch .9s cubic-bezier(.2,1.35,.4,1)" }}>
      {bite ? (
        <>
          {text.slice(0, -1)}
          <span className="relative">
            {text.slice(-1)}
            {bite}
          </span>
        </>
      ) : (
        text
      )}
    </As>
  );
}

/** Czy jest otwarte. Liczone dopiero w przeglądarce, w strefie Sardynii. */
export function useOpenStatus(): OpenStatus | null {
  const { content } = useMenu();
  const [s, setS] = useState<OpenStatus | null>(null);
  useEffect(() => {
    const f = () => setS(openStatus());
    f();
    const id = setInterval(f, 30000);
    return () => clearInterval(id);
  }, [content.hours]);
  return s;
}

export function StatusLine({ className = "" }: { className?: string }) {
  const s = useOpenStatus();
  const { tx, locale } = useSite();
  let text = "";
  if (s?.kind === "open") text = tx("status.open", { t: s.until });
  else if (s?.kind === "today") text = tx("status.today", { t: s.at });
  else if (s?.kind === "day") text = tx("status.day", { d: dayName(s.weekday, locale), t: s.at });
  else if (s) text = tx("status.closed");
  return (
    <span className={`inline-flex min-h-[1.5em] items-center gap-2.5 ${className}`}>
      {s && (
        <>
          <span className="relative grid h-2.5 w-2.5 flex-none place-items-center">
            <span className={`h-2.5 w-2.5 rounded-full ${s.kind === "open" ? "bg-amber" : "border-2 border-current opacity-60"}`} />
          </span>
          {text}
        </>
      )}
    </span>
  );
}

/** Nazwa dnia tygodnia w języku strony (0 = niedziela). */
export const dayName = (wd: number, locale: string, style: "long" | "short" = "long") =>
  new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 4 + wd)));

export function HoursTable({ className = "" }: { className?: string }) {
  const { tx, locale } = useSite();
  const [today, setToday] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setToday(romeParts().weekday), []);
  return (
    <ul className={className}>
      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
        <li key={d} className={`flex items-baseline justify-between gap-6 py-1.5 ${today === d ? "font-bold" : "opacity-75"}`}>
          <span className="first-letter:uppercase">{dayName(d, locale)}</span>
          <span className="tabular-nums">
            {(OPENING[d] ?? []).length ? OPENING[d].map(([a, b]) => `${hhmm(a)}–${hhmm(b)}`).join("  ") : tx("hours.closed")}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Jedno miejsce dla wszystkich akcji: przyciski, słowa w opisie, pomocnik. */
export function useAct() {
  const stage = useStage();
  const { tel, orderingEnabled, show } = useSite();
  const { openReserve } = useReservation();
  return (action: ButtonAction | string, el?: Element | null, url?: string) => {
    const r = el?.getBoundingClientRect();
    const from = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
    const menuAt = (cat: string) => {
      window.dispatchEvent(new CustomEvent("spabi-menu", { detail: { cat } }));
      setTimeout(() => stage.go(document.getElementById(`cat-${cat}`) ? `#cat-${cat}` : "#menu", from), 60);
    };
    if (action.startsWith("menu:")) return menuAt(action.slice(5));
    switch (action) {
      case "menu":
        return stage.go("#menu", from);
      case "contact":
        return stage.go("#contatti", from);
      case "where":
        return stage.go("#dove", from);
      case "hunger":
        return show("hunger") ? stage.go("#fame", from) : stage.go("#menu", from);
      case "veranda":
        window.dispatchEvent(new CustomEvent("spabi-veranda"));
        return stage.go("#top", from);
      case "order":
        // zamówienia online wyłączone w panelu → na wynos zamawia się telefonem
        if (orderingEnabled) return openReserve();
        window.location.href = tel;
        return;
      case "call":
        window.location.href = tel;
        return;
      case "hours":
        return void window.dispatchEvent(new CustomEvent("spabi-dock", { detail: "hours" }));
      case "lang":
        return void window.dispatchEvent(new CustomEvent("spabi-dock", { detail: "lang" }));
      case "link":
        if (url) window.open(url, url.startsWith("/") ? "_self" : "_blank", "noopener");
    }
  };
}
