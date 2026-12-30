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

const TOPICS = ["contact.t1", "contact.t2", "contact.t3", "contact.t4"] as const;
const CELL = "peer block h-[3.75rem] w-full bg-transparent pt-[1.15rem] text-[1.0625rem] font-semibold !outline-none";
const ICON = {
  name: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",
  phone: "M6.5 3.5h3l1.6 4.2-2 1.5a12 12 0 0 0 5.7 5.7l1.5-2 4.2 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z",
  email: "M3.500 6h17v12h-17zM4 6.500l8 6.500 8-6.500",
};

const ISO: Record<Locale, string> = { it: "IT", pl: "PL", en: "GB", es: "ES", fr: "FR", de: "DE" };

export default function Contact() {
  const { tx, locale, info, tel, show } = useSite();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState("");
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
    const text = topic ? `${tx(topic as "contact.t1")}: ${body.trim()}` : body.trim();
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
              <button type="button" onClick={() => { setSent(false); setBody(""); setTopic(""); }} className="btn bitten mt-7" style={{ "--btn": "var(--color-ink)" } as React.CSSProperties}>
                {tx("contact.again")}
              </button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={send} exit={{ opacity: 0, y: -16, transition: { duration: 0.15 } }} className="relative w-full max-w-[34rem] self-start rounded-[1.6rem] bg-white shadow-[0_24px_60px_-30px_rgb(90_20_10/.45)] lg:mt-6" noValidate>
              <label className="block px-5 pt-5">
                <span className="font-display block text-[1.45rem] leading-tight">{tx("contact.body")}</span>
                <textarea
                  rows={3}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    e.target.style.height = "";
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 260)}px`;
                  }}
                  placeholder={tx("chat.ph")}
                  required
                  maxLength={2000}
                  className="mt-2 block w-full resize-none bg-transparent text-[1.125rem] leading-[1.45] !outline-none placeholder:text-ink/50"
                />
              </label>
              <div role="group" aria-label={tx("contact.body")} className="flex flex-wrap gap-1.5 px-4 pb-4 pt-1">
                {TOPICS.map((k) => (
                  <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic((v) => (v === k ? "" : k))} className={`min-h-11 rounded-[0.8rem] px-3.5 text-[0.98rem] font-bold transition-[background-color,color,scale] duration-200 active:scale-95 ${topic === k ? "bg-red text-white" : "bg-ink/[0.06] text-ink"}`}>
                    {tx(k)}
                  </button>
                ))}
              </div>
              <div className="border-t border-ink/10">
                <Cell icon={ICON.name} ok={name.trim().length > 1} label={tx("contact.name")}>
                  <input className={CELL} name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder=" " aria-label={tx("contact.name")} maxLength={80} />
                </Cell>
                <Cell icon={ICON.phone} ok={digits >= 5} label={tx("contact.phone")} before={<DialSelect value={dial} onChange={setDial} searchPlaceholder={tx("contact.search")} className="flex h-11 items-center gap-1.5 rounded-[0.7rem] bg-ink/[0.06] px-2.5 font-semibold" />}>
                  <input className={CELL} type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => { setPhone(e.target.value); if (err) setErr(""); }} placeholder=" " aria-label={tx("contact.phone")} required maxLength={18} />
                </Cell>
                <Cell icon={ICON.email} ok={/\S@\S+\.\S/.test(email)} label={tx("contact.email")}>
                  <input className={CELL} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder=" " aria-label={tx("contact.email")} maxLength={120} />
                </Cell>
              </div>
              {/* pułapka na boty: człowiek tego nie widzi */}
              <input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[999rem] h-0 w-0 opacity-0" aria-hidden="true" name="website" />

              <div className="p-3">
                {err && <p role="alert" className="mb-3 rounded-[1rem] bg-pink px-4 py-3 font-bold text-ink">{err}</p>}
                <button type="submit" disabled={busy || !body.trim()} className="btn bitten h-[3.6rem] w-full !rounded-[1.05rem] text-[1.1rem]">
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

/** Wiersz formularza: znaczek zmienia się w ptaszka, gdy pole jest gotowe, a podpis odjeżdża nad wpisany tekst. */
function Cell({ icon, ok, label, before, children }: { icon: string; ok: boolean; label: string; before?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-ink/10 px-4 transition-colors duration-200 focus-within:bg-pink/30">
      <span aria-hidden="true" className={`grid h-10 w-10 flex-none place-items-center rounded-[0.8rem] transition-[background-color,color] duration-300 ${ok ? "bg-basil text-white" : "bg-pink text-red"}`}>
        <svg key={String(ok)} viewBox="0 0 24 24" className="pop h-5 w-5 !origin-center" fill="none" stroke="currentColor" strokeWidth={ok ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round"><path d={ok ? "M5 12.500l4.500 4.500L19 7.500" : icon} /></svg>
      </span>
      {before}
      <span className="relative min-w-0 flex-1">
        {children}
        <span aria-hidden="true" className="pointer-events-none absolute left-0 top-[1.15rem] block w-full origin-left truncate text-ink/60 transition-transform duration-200 ease-out peer-focus:-translate-y-[.72rem] peer-focus:scale-[.76] peer-[:not(:placeholder-shown)]:-translate-y-[.72rem] peer-[:not(:placeholder-shown)]:scale-[.76]">{label}</span>
      </span>
    </div>
  );
}
