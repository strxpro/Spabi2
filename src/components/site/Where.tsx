"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/lib/MenuProvider";
import { PREVIEW } from "@/lib/supabaseConfig";
import { HoursTable, Next, Pull, StatusLine } from "./bits";

/** DOJAZD: prawdziwe wejście ze zdjęcia klienta, adres, godziny i mapa otwierana na życzenie. */
export default function Where() {
  const { tx, info, img, mapsUrl, tel, show } = useSite();
  const [map, setMap] = useState(false);
  const pic = useRef<HTMLDivElement>(null);
  // zdjęcie wejścia rośnie razem z przewijaniem: z okienka do pełnego kadru
  useGSAP(() => {
    if (!pic.current) return;
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      const st = { trigger: pic.current, start: "top 96%", end: "center 56%", scrub: 0.6 };
      gsap.fromTo(pic.current, { clipPath: "inset(16% 20% 16% 20% round 4rem)" }, { clipPath: "inset(0% 0% 0% 0% round 1.6rem)", ease: "none", scrollTrigger: st });
      gsap.fromTo(".where-pic", { scale: 1.32 }, { scale: 1, ease: "none", scrollTrigger: st });
    });
  }, { scope: pic });
  if (!show("where")) return null;
  const facts = [tx("where.f1"), tx("where.f2"), tx("where.f3"), tx("where.f4")].filter((f) => f.trim());

  return (
    <section id="dove" data-stop className="relative scroll-mt-14 md:scroll-mt-20 overflow-clip text-white">
      <div className="wrap pb-[clamp(3rem,7vw,6rem)] pt-[clamp(1.5rem,4vw,3.5rem)]">
        <Pull size="clamp(2.8rem, 12.5vw, 8rem)" text={tx("where.title")} className="max-w-[12ch] text-pink" to={90} />
        <div className="mt-10 grid gap-x-[6vw] gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <figure>
            {/* mapa otwiera się kołem z miejsca pinezki, na wierzchu zdjęcia */}
            <div ref={pic} className="relative overflow-hidden rounded-[1.6rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img("entrance")} alt={tx("where.hint")} loading="lazy" width={700} height={510} className="where-pic aspect-[7/5.1] w-full object-cover" />
              {!PREVIEW && (
                <>
                  <div className="absolute inset-0 bg-night" style={{ clipPath: `circle(${map ? "150%" : "0%"} at 88% 88%)`, transition: "clip-path .8s cubic-bezier(.7,0,.2,1)" }}>
                    {map && (
                      <iframe
                        title={tx("where.map")}
                        src={`https://maps.google.com/maps?q=${encodeURIComponent(info.mapsQuery)}&z=17&output=embed`}
                        className="h-full w-full border-0"
                        loading="lazy"
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                    )}
                  </div>
                  <button type="button" onClick={() => setMap((v) => !v)} aria-expanded={map} className="btn bitten absolute bottom-3 right-3" style={{ "--btn": "#fff", "--btn-ink": "var(--color-ink)" } as React.CSSProperties}>
                    {map ? tx("nav.close") : tx("where.map")}
                  </button>
                </>
              )}
            </div>
            <figcaption className="mt-3 max-w-[46ch] text-[1.05rem]">{tx("where.hint")}</figcaption>
          </figure>

          <div>
            <address className="text-[1.35rem] font-bold not-italic leading-snug">
              {info.street}
              <br />
              {info.city}
            </address>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn bitten" style={{ "--btn": "var(--color-pink)", "--btn-ink": "var(--color-ink)" } as React.CSSProperties}>
                {tx("where.go")} <Next />
              </a>
              <a href={tel} className="btn bitten" style={{ "--btn": "rgb(255 255 255 / .14)" } as React.CSSProperties}>
                {info.phone}
              </a>
            </div>
            <ul className="mt-8 grid gap-2 text-[1.05rem]">
              {facts.map((f) => (
                <li key={f} className="flex items-baseline gap-3">
                  <Next className="!h-3 !w-4 text-pink" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-9">
              <h3 className="big text-[1.9rem]">{tx("hours.title")}</h3>
              <StatusLine className="mb-3 mt-2" />
              <HoursTable />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
