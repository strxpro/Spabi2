"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/lib/MenuProvider";
import { FacebookIcon, InstagramIcon } from "../SocialIcons";
import { Next, Pull, StatusLine, useAct } from "./bits";
import Morph from "./Morph";
import PizzaBites from "./PizzaBites";
import { useStage } from "./Stage";

/**
 * STOPKA: nad nocnym horyzontem wschodzi pizza zamiast księżyca. Obraca się z przewijaniem,
 * a każde dotknięcie to kęs; po ośmiu wschodzi następna. Nad nią ostatnie zdanie z opisu klienta,
 * etykieta z najważniejszymi drogami i trzy przyciski, które zmieniają się w okna (Morph).
 */
export default function Footer() {
  const { tx, info, img, tel, mapsUrl, show } = useSite();
  const act = useAct();
  const stage = useStage();
  const root = useRef<HTMLElement>(null);
  const wish = useRef<HTMLDivElement>(null);
  const [bit, setBit] = useState(0);
  const [bites, setBites] = useState(0);
  const pizza = Math.floor(bites / 8);
  const pics = ["pizza1", "pizza3", "pizza2", "pizza4"] as const;

  useEffect(() => {
    const el = wish.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setTimeout(() => setBit(0.6), 900);
        setTimeout(() => setBit(1), 1250);
      },
      { rootMargin: "0px 0px -20% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const st = { trigger: ".moon", start: "top bottom", end: "bottom bottom", scrub: 0.8 };
        gsap.fromTo(".moon-in", { yPercent: 34, rotate: -70 }, { yPercent: 0, rotate: 0, ease: "none", scrollTrigger: st });
        gsap.fromTo(".moon-glow", { opacity: 0.1, scale: 0.7 }, { opacity: 1, scale: 1, ease: "none", scrollTrigger: st });
      });
    },
    { scope: root }
  );

  const vars = { company: info.company, street: info.street, city: info.city, email: info.email, phone: info.phone };
  /** Tekst z panelu: akapity oddziela pusta linia, pierwsza linia akapitu to nagłówek. */
  const doc = (text: string) =>
    text.split(/\n\s*\n/).map((p, i) => {
      const [h, ...rest] = p.trim().split("\n");
      return (
        <section key={i} className="mt-5 first:mt-0">
          <h3 className="text-[1.15rem] font-bold">{h}</h3>
          <p className="mt-1 whitespace-pre-line opacity-80 [overflow-wrap:anywhere]">{rest.join("\n")}</p>
        </section>
      );
    });
  const pill = "bitten min-h-12 rounded-[0.9rem] bg-[#2b2424] px-5 font-bold text-white";
  const go = "group flex w-full items-center justify-between gap-3 py-2.5 text-left";
  const word = "big pull text-[clamp(1.75rem,8vw,2.6rem)] [font-stretch:76%] group-hover:text-pink group-hover:[font-stretch:96%]";
  const ways = [
    { on: show("menu"), label: tx("menu.title"), run: "menu" },
    { on: show("hunger"), label: tx("hunger.title"), run: "hunger" },
    { on: show("contact"), label: tx("contact.title"), run: "contact" },
    { on: show("where"), label: tx("where.go"), run: "where" },
  ].filter((w) => w.on);

  return (
    <footer ref={root} id="fondo" data-stop className="relative overflow-clip text-white">
      <div className="wrap relative z-10 pt-[clamp(3rem,9vw,7rem)]">
        <p className="max-w-[34ch] text-[clamp(1.15rem,4.6vw,1.6rem)] leading-snug">{tx("footer.thanks")}</p>
        <div ref={wish} className="relative mt-5 w-fit pr-[0.1em]">
          <Pull
            as="p"
            text={tx("footer.wish")}
            size="clamp(3.4rem, 17.5vw, 13rem)"
            className="text-pink"
            from={50}
            to={88}
            bite={
              <svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-[0.1em] -right-[0.27em] h-[0.78em] w-[0.78em]"
                style={{ transform: `scale(${bit})`, transformOrigin: "100% 100%", transition: "transform .22s var(--ease-chomp)" }}
                fill="var(--color-night)"
              >
                <circle cx="62" cy="62" r="42" />
                {[...Array(7)].map((_, i) => {
                  const a = Math.PI * 1.25 + ((i - 3) / 6) * Math.PI * 1.1;
                  return <circle key={i} cx={62 + Math.cos(a) * 40} cy={62 + Math.sin(a) * 40} r="11" />;
                })}
              </svg>
            }
          />
        </div>

        {/* etykieta: dokąd dalej i jak nas złapać */}
        <div className="label mt-[clamp(2.5rem,7vw,5rem)] bg-[#150d0e] px-7 py-8 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-x-16 md:px-12 md:py-12">
          <ul>
            {ways.map((w) => (
              <li key={w.run} className="border-b border-white/15 last:border-0">
                <button type="button" onClick={(e) => act(w.run, e.currentTarget)} className={go}>
                  <span className={word}>{w.label}</span>
                  <Next className="!h-4 !w-5 text-red" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col justify-between gap-7 md:mt-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img("logoNight")} alt="Spabi Next" width={882} height={308} loading="lazy" className="w-[min(64vw,17rem)]" />
            <div className="text-[1.05rem]">
              <StatusLine className="font-semibold" />
              <p className="mt-3"><a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/40 underline-offset-4 hover:text-pink">{info.street}, {info.city}</a></p>
              <p className="mt-1 flex flex-wrap gap-x-6 gap-y-1 font-bold">
                <a href={tel} className="hover:text-pink">{info.phone}</a>
                {info.email && <a href={`mailto:${info.email}`} className="hover:text-pink">{info.email}</a>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {info.instagram && (
                <a href={info.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="bitten grid h-13 w-13 place-items-center rounded-[1rem] bg-white text-ink">
                  <InstagramIcon className="h-6 w-6" />
                </a>
              )}
              {info.facebook && (
                <a href={info.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="bitten grid h-13 w-13 place-items-center rounded-[1rem] bg-white text-ink">
                  <FacebookIcon className="h-7 w-7" />
                </a>
              )}
              <button type="button" onClick={() => stage.glide("#top")} className="btn bitten" style={{ "--btn": "var(--color-pink)", "--btn-ink": "var(--color-ink)" } as React.CSSProperties}>
                {tx("footer.top")} <Next className="-rotate-90" />
              </button>
            </div>
          </div>
        </div>

        <div data-calm className="mt-9 flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
          <div className="flex flex-wrap gap-2">
            <Morph className={pill} face={tx("legal.privacy")} title={tx("legal.privacy")}>{doc(tx("legal.privacyText", vars))}</Morph>
            <Morph className={pill} face={tx("legal.terms")} title={tx("legal.terms")} event="spabi-open-legal">{doc(tx("legal.termsText", vars))}</Morph>
            <Morph className={pill} face={tx("legal.cookies")} title={tx("legal.cookies")}><p className="text-[1.2rem] leading-snug">{tx("cookies.text")}</p></Morph>
          </div>
          <div className="text-[0.95rem] leading-relaxed">
            <p>© {new Date().getFullYear()} {info.company}. {tx("footer.rights")}.</p>
            {info.vat && <p className="opacity-75">P. IVA {info.vat}</p>}
            <p className="opacity-75">{tx("footer.by")} <a href="https://claudiotaras.com" target="_blank" rel="noopener" className="font-bold underline decoration-white/40 underline-offset-4 hover:text-pink">claudiotaras.com</a></p>
          </div>
        </div>
      </div>

      {/* wschód pizzy */}
      <div className="moon relative mt-6 h-[62vw] max-h-[34rem] md:h-[36vw]">
        <div aria-hidden="true" className="moon-glow absolute left-1/2 top-[-29vw] aspect-square w-[190vw] max-w-[96rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(242_150_60/.5),rgb(213_18_30/.22)_52%,transparent_78%)] md:top-[-20vw] md:w-[110vw]" />
        <div className="absolute left-1/2 top-[8vw] w-[116vw] max-w-[58rem] -translate-x-1/2 md:top-[4vw] md:w-[62vw]"><button
          type="button"
          aria-label={tx("footer.bite")}
          onClick={() => { setBites((n) => n + 1); navigator.vibrate?.(14); }}
          className="moon-in block aspect-square w-full rounded-full"
        >
          <PizzaBites src={img(pics[pizza % 4])} n={bites % 8} turn={bites} className="block w-full" />
        </button></div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-night to-transparent" />
      </div>
    </footer>
  );
}
