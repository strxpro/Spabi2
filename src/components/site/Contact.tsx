"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Locale } from "@/i18n/config";
import { useSite } from "@/lib/MenuProvider";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { PREVIEW } from "@/lib/supabaseConfig";
import { supabase } from "@/lib/supabase";
import DialSelect, { DIAL_COUNTRIES, type DialCountry } from "../DialSelect";
import { Next, Pull } from "./bits";
import type { BoxMode, BoxState } from "./box3d";
import PizzaBox from "./PizzaBox";

/**
 * KONTAKT: tylko wiadomość, bez rezerwacji. Obieg ten sam co dotąd (/api/contact → tłumaczenie na włoski,
 * zapis w panelu, e-mail i Telegram). Kopertą jest pudełko z pizzą w 3D: każde pole dorzuca składnik,
 * na wieku pisze się wiadomość, a po wysłaniu wieko się zamyka. To tylko obraz: formularz działa też bez niego.
 */

const ISO: Record<Locale, string> = { it: "IT", pl: "PL", en: "GB", es: "ES", fr: "FR", de: "DE" };

export default function Contact() {
  const { tx, locale, info, tel, show } = useSite();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [trap, setTrap] = useState("");
  const [dial, setDial] = useState<DialCountry>(() => DIAL_COUNTRIES.find((c) => c.iso === ISO[locale]) ?? DIAL_COUNTRIES[0]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(false);
  const stageBox = useRef<HTMLDivElement>(null);

  const digits = phone.replace(/\D/g, "").length;
  const mode3d: BoxMode = busy ? "sending" : sent ? "sent" : err ? "error" : "open";
  const box = useMemo<BoxState>(
    () => ({ mode: mode3d, name: name.trim(), phone: digits >= 5, email: /\S@\S+\.\S/.test(email), body: body.trim(), hint: tx("contact.body"), thanks: tx("contact.seal") }),
    [name, digits, email, body, mode3d, tx]
  );

  // kierunkowy idzie za językiem, dopóki numer jest pusty
  useEffect(() => {
    if (phone.trim()) return;
    const c = DIAL_COUNTRIES.find((x) => x.iso === ISO[locale]);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (c) setDial(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const num = phone.replace(/[^\d\s-]/g, "").trim();
    if (num.replace(/\D/g, "").length < 5) return setErr(tx("contact.needPhone"));
    setBusy(true);
    setErr("");
    (document.activeElement as HTMLElement | null)?.blur();
    // na telefonie pudełko jest wyżej niż przycisk: podjeżdżamy, żeby było widać, jak się zamyka
    const seat = stageBox.current?.getBoundingClientRect();
    if (seat && (seat.top < 40 || seat.bottom > window.innerHeight)) smoothScrollTo(stageBox.current, { block: "center" });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shut = new Promise((done) => setTimeout(done, calm ? 0 : 1150));
    const full = `${dial.dial} ${num}`;
    const text = body.trim();
    try {
      if (PREVIEW) {
        // podgląd nie ma serwera: pokazuje sam ruch i mówi o tym wprost
        await shut;
        setDemo(true);
        return setSent(true);
      }
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "message", name: name.trim(), email: email.trim(), phone: full, body: text, lang: locale, website: trap }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean };
      if (!j.ok) {
        // serwer bez kluczy albo chwilowo leży: wiadomość i tak trafia do panelu
        if (!supabase) throw new Error("offline");
        const { error } = await supabase.from("messages").insert({
          name: name.trim() || null, email: email.trim() || null, phone: full, body: text,
        });
        if (error) throw error;
      }
      await shut;
      setSent(true);
    } catch {
      setErr(tx("contact.error", { p: info.phone }));
    } finally {
      setBusy(false);
    }
  };

  if (!show("contact")) return null;

  return (
    <section id="contatti" data-stop className="relative scroll-mt-14 md:scroll-mt-20 text-ink">
      <div className="wrap grid gap-x-[5vw] gap-y-6 pb-[clamp(3rem,7vw,6rem)] pt-[clamp(1.5rem,4vw,3.5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr]">
        <div>
          <Pull size="var(--ct)" text={tx("contact.title")} className="max-w-[9ch] text-red [--ct:clamp(3rem,14vw,8rem)] lg:[--ct:clamp(3.2rem,6vw,6rem)]" to={92} />
          <p className="mt-5 max-w-[36ch] text-[1.125rem]">{tx("contact.sub")}</p>
          <p className="mt-4 flex flex-wrap gap-x-7 gap-y-1 text-[1.125rem] font-bold">
            <a href={tel} className="w-fit underline decoration-2 underline-offset-4 hover:text-red">{info.phone}</a>
            {info.email && <a href={`mailto:${info.email}`} className="w-fit underline decoration-2 underline-offset-4 hover:text-red">{info.email}</a>}
          </p>
        </div>

        {/* pizza na pierwszym planie: na telefonie na całą szerokość, na komputerze obok pola i cały czas w zasięgu wzroku */}
        <div ref={stageBox} className="max-lg:-mb-3 max-lg:mt-7 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <PizzaBox state={box} className="mx-auto aspect-[1/1.3] max-h-[68svh] w-full lg:aspect-[1/1.12] lg:max-h-[88svh]" />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} role="status" className="self-start lg:mt-6">
              <p className="big max-w-[15ch] text-[clamp(1.9rem,8vw,3.2rem)] text-red">{tx("contact.ok")}</p>
              {demo && <p className="mt-3 max-w-[40ch]">Anteprima: qui si vede solo l&apos;animazione, il messaggio non è partito.</p>}
              <button type="button" onClick={() => { setSent(false); setBody(""); }} className="btn bitten mt-7" style={{ "--btn": "var(--color-ink)" } as React.CSSProperties}>
                {tx("contact.again")}
              </button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={send} exit={{ opacity: 0, y: -16, transition: { duration: 0.15 } }} className="grid grid-cols-[minmax(0,1fr)] gap-5 self-start" noValidate>
              <textarea className="field resize-none" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder={tx("contact.body")} aria-label={tx("contact.body")} required maxLength={2000} />
              <input className="field" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={tx("contact.name")} aria-label={tx("contact.name")} maxLength={80} />
              <div className="flex items-end gap-3">
                <DialSelect value={dial} onChange={setDial} searchPlaceholder={tx("contact.search")} />
                <input className="field min-w-0 flex-1" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={tx("contact.phone")} aria-label={tx("contact.phone")} required maxLength={18} />
              </div>
              <input className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tx("contact.email")} aria-label={tx("contact.email")} maxLength={120} />
              {/* pułapka na boty: człowiek tego nie widzi */}
              <input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[999rem] h-0 w-0 opacity-0" aria-hidden="true" name="website" />

              <div>
                {err && <p role="alert" className="mb-3 font-bold text-red-deep">{err}</p>}
                <button type="submit" disabled={busy || !body.trim()} className="btn bitten w-full sm:w-auto">
                  {busy ? tx("contact.sending") : tx("contact.send")} <Next />
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
