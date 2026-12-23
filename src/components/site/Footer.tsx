"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSite } from "@/lib/MenuProvider";
import LegalLinks from "../LegalLinks";
import { FacebookIcon, InstagramIcon } from "../SocialIcons";
import { EdgeBite, Pull } from "./bits";

/** Ostatnie zdanie z opisu klienta. Życzenie jest napoczęte: z ostatniej litery ktoś już ugryzł. */
export default function Footer() {
  const { tx, info, img } = useSite();
  const wish = useRef<HTMLDivElement>(null);
  const [bit, setBit] = useState(0);
  const [cookies, setCookies] = useState(false);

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
    const open = () => setCookies(true);
    window.addEventListener("spabi-open-cookies", open);
    return () => {
      io.disconnect();
      window.removeEventListener("spabi-open-cookies", open);
    };
  }, []);

  return (
    <footer id="fondo" data-stop className="relative overflow-clip bg-night text-white">
      <EdgeBite color="var(--color-pink)" at="28%" />
      <div className="wrap pb-40 pt-[clamp(8rem,24vw,14rem)] md:pb-36">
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

        <div className="mt-[clamp(3.5rem,10vw,7rem)] flex flex-wrap items-end justify-between gap-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img("logoNight")} alt="Spabi Next" width={882} height={308} loading="lazy" className="w-[min(70vw,17rem)]" />
          {(info.facebook || info.instagram) && (
            <div className="flex gap-2.5">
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
            </div>
          )}
        </div>
        <div data-calm className="mt-8 border-t border-white/20 pt-5 text-[0.95rem]">
          <p className="opacity-75">© {new Date().getFullYear()} Spabi Next. {tx("footer.rights")}.</p>
          <LegalLinks />
        </div>
      </div>

      <AnimatePresence>
        {cookies && (
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} role="dialog" aria-label="Cookie" className="fixed inset-x-0 bottom-24 z-[60] mx-auto w-[min(calc(100vw-2rem),30rem)] rounded-[1.2rem] bg-white p-5 text-ink shadow-[0_16px_50px_-10px_rgb(0_0_0/0.5)]">
            <p>{tx("cookies.text")}</p>
            <button type="button" className="btn bitten mt-4" onClick={() => setCookies(false)}>{tx("cookies.ok")}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
}
