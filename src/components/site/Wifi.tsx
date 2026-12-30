"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MENU_INFO } from "@/lib/menuInfo";
import { useSite } from "@/lib/MenuProvider";
import { Next } from "./bits";
import { useStage } from "./Stage";

/**
 * WI-FI JEDNYM PRZYCISKIEM.
 * Żadna przeglądarka nie pozwala stronie samej wejść do sieci, więc robimy najkrótszą drogę, jaką daje telefon:
 * - „Połącz": hasło trafia do schowka i rozwija się kod,
 * - „Skopiuj hasło": samo hasło, bez rozwijania,
 * - Android: otwierają się od razu ustawienia Wi-Fi (system dopuszcza ten jeden skrót ze strony),
 * - iPhone: kod jest zwykłym obrazkiem, więc przytrzymany palcem daje dołączenie do sieci,
 * - komputer i reszta stolika: ten sam kod do zeskanowania.
 * Kod powstaje z danych w panelu, więc po zmianie hasła jest od razu aktualny.
 */

type Device = "android" | "ios" | "desk";
const device = (): Device => {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return "desk";
};

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // starsze przeglądarki i strona osadzona w ramce
    const t = document.createElement("textarea");
    t.value = text;
    t.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.append(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

export default function Wifi() {
  const { tx, locale, info } = useSite();
  const m = MENU_INFO[locale];
  const stage = useStage();
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState<Device>("desk");
  const [copied, setCopied] = useState(false);
  const pass = info.wifiPassword;

  const grab = async () => {
    setCopied(false);
    const ok = await copy(pass);
    setTimeout(() => setCopied(ok), 90);
  };
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 3200);
    return () => clearTimeout(t);
  }, [copied]);

  const connect = async () => {
    if (open) return setOpen(false);
    const d = device();
    setOn(d);
    setOpen(true);
    // karta podjeżdża do góry, żeby cały kod był na ekranie
    setTimeout(() => stage.glide("#wifi"), 60);
    setCopied(await copy(pass));
    if (d === "android") window.location.href = "intent:#Intent;action=android.settings.WIFI_SETTINGS;end";
  };

  return (
    <div id="wifi" className="label scroll-mt-20 bg-ink text-white md:flex md:min-h-full md:flex-col md:justify-center">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 p-6 md:grid md:grid-cols-[auto_1fr] md:gap-x-6 md:gap-y-5 md:p-9 lg:gap-x-10 lg:p-12">
        <Waves live={open} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold opacity-75">{m.wifiLabel}</p>
          <p className="big mt-0.5 break-all text-[clamp(1.45rem,6.4vw,2.2rem)] lg:text-[2.9rem]">{info.wifiName}</p>
        </div>
        {pass ? (
          <div className="flex w-full flex-wrap gap-2.5 md:col-start-2">
            <button type="button" aria-expanded={open} onClick={() => void connect()} className="btn bitten grow sm:grow-0">
              {open ? tx("nav.close") : m.wifiConnect} {!open && <Next className="nudge" />}
            </button>
            <button type="button" onClick={() => void grab()} className="btn relative grow overflow-hidden !bg-white/12 !text-white sm:grow-0">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={String(copied)} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -26, opacity: 0 }} transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }} className="flex items-center gap-2 whitespace-nowrap" aria-live="polite">
                  <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={copied ? "M5 12.5l4.5 4.5L19 7.5" : "M9 9h10v11H9zM15 9V4H5v11h4"} /></svg>
                  {copied ? m.wifiCopied : m.wifiCopy}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        ) : (
          <p className="w-full text-[1.05rem] font-semibold md:col-start-2">{tx("wifi.ask")}</p>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden" role="status">
            <div className="grid items-center gap-x-8 gap-y-5 px-6 pb-8 sm:grid-cols-[auto_1fr] md:px-9">
              <Code name={info.wifiName} pass={pass} label={m.wifiScanHint} />
          <div>
            <p className="text-[1.125rem] font-semibold leading-snug">{on === "desk" ? m.wifiScanHint : tx(`wifi.${on}`, { n: info.wifiName })}</p>
            {on !== "desk" && <p className="mt-3 opacity-75">{tx("wifi.friends")}</p>}
            <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
              <span className="opacity-75">{m.wifiPasswordLabel}</span>
              <strong className="select-all text-[1.35rem]">{pass}</strong>
            </p>
          </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Znak Wi-Fi: fale idą spokojnie, a po dotknięciu „łapią zasięg" jedna po drugiej. */
function Waves({ live }: { live: boolean }) {
  return (
    <svg viewBox="0 0 48 40" className="h-12 w-14 flex-none md:row-span-2 md:h-16 md:w-20 lg:h-32 lg:w-40" fill="none" stroke="var(--color-pink)" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
      <circle cx="24" cy="34" r="3.6" fill="var(--color-red)" stroke="none" />
      {["M16.5 25.5a11 11 0 0 1 15 0", "M10 18a20.5 20.5 0 0 1 28 0", "M3.5 10.5a30 30 0 0 1 41 0"].map((d, i) => (
        <path key={i} d={d} className="wave" style={{ animationDelay: `${i * 0.16}s`, animationDuration: live ? ".9s" : "2.8s", animationIterationCount: live ? 2 : "infinite" }} />
      ))}
    </svg>
  );
}

/** Kod QR składa się z kropek, które wylatują ze znaku Wi-Fi. Na końcu leży zwykły obrazek: jego rozpoznaje telefon. */
function Code({ name, pass, label }: { name: string; pass: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [src, setSrc] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let dead = false, raf = 0;
    const esc = (v: string) => v.replace(/([\\;,:"])/g, "\\$1");
    void import("qrcode").then(async (qr) => {
      const text = `WIFI:T:WPA;S:${esc(name)};P:${esc(pass)};;`;
      const level = { errorCorrectionLevel: "M" as const };
      const url = await qr.toDataURL(text, { ...level, margin: 2, width: 720, color: { dark: "#21090bff", light: "#ffffffff" } });
      if (dead) return;
      setSrc(url);
      const c = canvas.current;
      const g = c?.getContext("2d");
      if (!c || !g || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setDone(true);
      const { size: n, data } = qr.create(text, level).modules;
      const W = (c.width = c.height = Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
      const u = W / (n + 4);
      const dots: { x: number; y: number; a: number; b: number; d: number }[] = [];
      for (let i = 0; i < n * n; i++) {
        if (!data[i]) continue;
        const x = ((i % n) + 2.5) * u, y = (Math.floor(i / n) + 2.5) * u;
        const ring = i % 9, r = ring < 1 ? 0.02 : [0.2, 0.36, 0.36, 0.52, 0.52, 0.52, 0.52, 0.36][ring - 1];
        const an = -Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 1.55;
        dots.push({ x, y, a: W * (0.5 + Math.cos(an) * r), b: W * (0.76 + Math.sin(an) * r), d: 0.25 + (Math.hypot(x - W / 2, y - W / 2) / W) * 0.75 + ((i * 0.37) % 1) * 0.12 });
      }
      const t0 = performance.now();
      const frame = (now: number) => {
        if (dead) return;
        const t = (now - t0) / 1000;
        g.clearRect(0, 0, W, W);
        let left = false;
        for (const p of dots) {
          const k = Math.min(1, Math.max(0, (t - p.d) / 0.75));
          if (k < 1) left = true;
          const e = 1 - Math.pow(1 - k, 4), s = u * (0.62 + 0.4 * e), swirl = Math.sin(k * Math.PI) * u * 2.4;
          g.fillStyle = `rgb(${213 - 180 * e} ${18 - 9 * e} ${30 - 19 * e})`;
          g.beginPath();
          g.roundRect(p.a + (p.x - p.a) * e + swirl - s / 2, p.b + (p.y - p.b) * e - swirl * 0.5 - s / 2, s, s, (s / 2) * (1 - e));
          g.fill();
        }
        if (left) raf = requestAnimationFrame(frame);
        else setDone(true);
      };
      raf = requestAnimationFrame(frame);
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [name, pass]);

  return (
    <div className="relative aspect-square w-[min(100%,15rem)] overflow-hidden rounded-[1rem] bg-white max-sm:mx-auto">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt={label} width={720} height={720} className="touch-hold relative h-full w-full" style={{ opacity: done ? 1 : 0 }} />}
    </div>
  );
}
