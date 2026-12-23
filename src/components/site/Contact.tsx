"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Locale } from "@/i18n/config";
import { useSite } from "@/lib/MenuProvider";
import { romeParts, tableTimes } from "@/lib/openingHours";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { PREVIEW } from "@/lib/supabaseConfig";
import { supabase } from "@/lib/supabase";
import DialSelect, { DIAL_COUNTRIES, type DialCountry } from "../DialSelect";
import { Next, Pull } from "./bits";
import type { BoxMode, BoxState } from "./box3d";
import PizzaBox from "./PizzaBox";

/**
 * KONTAKT: ten sam obieg co dotąd (/api/contact → tłumaczenie na włoski, zapis w panelu,
 * e-mail i Telegram). Kopertą jest pudełko na pizzę w 3D: rośnie w nim pizza, na wieku pisze się wiadomość,
 * a po wysłaniu wieko się zamyka. To tylko obraz: formularz działa też bez niego. Zakładka stolika pojawia się, gdy rezerwacje są włączone w panelu albo przez bota.
 */

const ISO: Record<Locale, string> = { it: "IT", pl: "PL", en: "GB", es: "ES", fr: "FR", de: "DE" };
type Kind = "message" | "table";

export default function Contact() {
  const { tx, locale, info, tel, reservationsEnabled, show } = useSite();
  const [kind, setKind] = useState<Kind>("message");
  const mode: Kind = reservationsEnabled ? kind : "message";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [people, setPeople] = useState(2);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [trap, setTrap] = useState("");
  const [dial, setDial] = useState<DialCountry>(() => DIAL_COUNTRIES.find((c) => c.iso === ISO[locale]) ?? DIAL_COUNTRIES[0]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Kind | null>(null);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(false);
  const stageBox = useRef<HTMLDivElement>(null);

  // co widać w pudełku: 2 kawałki na start i po 2 za imię, numer i wiadomość (albo dzień i godzinę)
  const digits = phone.replace(/\D/g, "").length;
  const mode3d: BoxMode = busy ? "sending" : sent ? "sent" : err ? "error" : "open";
  const box = useMemo<BoxState>(() => {
    const when = mode === "table" && day ? `${new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`))}${time ? `, ${time}` : ""}` : "";
    const third = mode === "table" ? Boolean(day && time) : Boolean(body.trim());
    return {
      slices: 2 + 2 * (Number(Boolean(name.trim())) + Number(digits >= 5) + Number(third)),
      mode: mode3d,
      name: name.trim(),
      line: mode === "table" ? [`${tx("contact.tabTable")}: ${people}`, when].filter(Boolean).join("\n") : "",
      body: body.trim(),
      hint: tx("contact.body"),
    };
  }, [name, digits, body, mode, day, time, people, mode3d, locale, tx]);

  // „Prenota" z ekranu otwarcia otwiera od razu właściwą zakładkę
  useEffect(() => {
    const h = () => { setSent(null); setErr(""); setKind("table"); };
    window.addEventListener("spabi-table", h);
    return () => window.removeEventListener("spabi-table", h);
  }, []);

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
    if (mode === "table" && !(day && time)) return setErr(tx("contact.needWhen"));
    setBusy(true);
    setErr("");
    (document.activeElement as HTMLElement | null)?.blur();
    // na telefonie pudełko jest wyżej niż przycisk: podjeżdżamy, żeby było widać, jak się zamyka
    const seat = stageBox.current?.getBoundingClientRect();
    if (seat && (seat.top < 40 || seat.bottom > window.innerHeight)) smoothScrollTo(stageBox.current, { block: "center" });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shut = new Promise((done) => setTimeout(done, calm ? 0 : 1150));
    const full = `${dial.dial} ${num}`;
    const when = mode === "table" ? `${day} ${time}` : "";
    const text = body.trim() || (mode === "table" ? "—" : "");
    try {
      if (PREVIEW) {
        // podgląd nie ma serwera: pokazuje sam ruch i mówi o tym wprost
        await shut;
        setDemo(true);
        return setSent(mode);
      }
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: mode, name: name.trim(), email: email.trim(), phone: full, body: text, people: mode === "table" ? String(people) : "", when, lang: locale, website: trap }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean };
      if (!j.ok) {
        // serwer bez kluczy albo chwilowo leży: wiadomość i tak trafia do panelu
        if (!supabase) throw new Error("offline");
        const { error } = await supabase.from("messages").insert({
          name: name.trim() || null, email: email.trim() || null, phone: full,
          body: (mode === "table" ? `🪑 RICHIESTA TAVOLO (${people} pers. ${when})\n\n` : "") + text,
        });
        if (error) throw error;
      }
      await shut;
      setSent(mode);
    } catch {
      setErr(tx("contact.error", { p: info.phone }));
    } finally {
      setBusy(false);
    }
  };

  if (!show("contact")) return null;

  return (
    <section id="contatti" data-stop className="relative scroll-mt-14 md:scroll-mt-20 text-ink">
      <div className="wrap grid gap-x-[7vw] gap-y-6 pb-[clamp(3rem,7vw,6rem)] pt-[clamp(1.5rem,4vw,3.5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="lg:self-start">
          <Pull size="var(--ct)" text={tx("contact.title")} className="max-w-[9ch] text-red [--ct:clamp(3rem,14vw,8rem)] lg:[--ct:clamp(3.2rem,6vw,6rem)]" to={92} />
          <p className="mt-5 max-w-[36ch] text-[1.125rem]">{tx("contact.sub")}</p>
          <p className="mt-4 flex flex-wrap gap-x-7 gap-y-1 text-[1.125rem] font-bold">
            <a href={tel} className="w-fit underline decoration-2 underline-offset-4 hover:text-red">{info.phone}</a>
            {info.email && <a href={`mailto:${info.email}`} className="w-fit underline decoration-2 underline-offset-4 hover:text-red">{info.email}</a>}
          </p>
          <div ref={stageBox}>
            <PizzaBox state={box} className="mx-auto mt-3 aspect-[1/0.94] max-h-[60svh] w-full max-w-[32rem] lg:mx-0" />
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} role="status" className="self-center">
              <p className="big max-w-[15ch] text-[clamp(1.9rem,8vw,3.2rem)] text-red">{tx(sent === "table" ? "contact.okTable" : "contact.ok")}</p>
              {demo && <p className="mt-3 max-w-[40ch]">Anteprima: qui si vede solo l&apos;animazione, il messaggio non è partito.</p>}
              <button type="button" onClick={() => { setSent(null); setBody(""); }} className="btn bitten mt-7" style={{ "--btn": "var(--color-ink)" } as React.CSSProperties}>
                {tx("contact.again")}
              </button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={send} exit={{ opacity: 0, y: -16, transition: { duration: 0.15 } }} className="grid grid-cols-[minmax(0,1fr)] gap-5 self-start lg:sticky lg:top-28 lg:mt-4" noValidate>
              {reservationsEnabled && (
                <div role="tablist" className="flex w-fit gap-1 rounded-[1rem] bg-ink/[0.07] p-1">
                  {(["message", "table"] as const).map((k) => (
                    <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => { setKind(k); setErr(""); }} className={`relative min-h-11 rounded-[0.8rem] px-5 font-bold ${mode === k ? "text-white" : ""}`}>
                      {mode === k && <motion.span layoutId="ct" className="absolute inset-0 rounded-[0.8rem] bg-red" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                      <span className="relative">{tx(k === "message" ? "contact.tabMsg" : "contact.tabTable")}</span>
                    </button>
                  ))}
                </div>
              )}

              <input className="field" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={tx("contact.name")} aria-label={tx("contact.name")} maxLength={80} />
              <div className="flex items-end gap-3">
                <DialSelect value={dial} onChange={setDial} searchPlaceholder={tx("contact.search")} />
                <input className="field min-w-0 flex-1" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={tx("contact.phone")} aria-label={tx("contact.phone")} required maxLength={18} />
              </div>
              <input className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tx("contact.email")} aria-label={tx("contact.email")} maxLength={120} />
              {/* pułapka na boty: człowiek tego nie widzi */}
              <input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[999rem] h-0 w-0 opacity-0" aria-hidden="true" name="website" />

              <AnimatePresence initial={false}>
                {mode === "table" && (
                  <motion.div key="t" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                    <TablePick people={people} setPeople={setPeople} day={day} setDay={(d) => { setDay(d); setTime(""); }} time={time} setTime={setTime} />
                  </motion.div>
                )}
              </AnimatePresence>

              <textarea className="field resize-none" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder={tx(mode === "table" ? "contact.bodyTable" : "contact.body")} aria-label={tx(mode === "table" ? "contact.bodyTable" : "contact.body")} required={mode === "message"} maxLength={2000} />
              <div>
                {err && <p role="alert" className="mb-3 font-bold text-red-deep">{err}</p>}
                <button type="submit" disabled={busy || (mode === "message" && !body.trim())} className="btn bitten w-full sm:w-auto">
                  {busy ? tx("contact.sending") : tx(mode === "table" ? "contact.sendTable" : "contact.send")} <Next />
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/** Stolik: ile osób, dzień (najbliższe trzy tygodnie), godzina z prawdziwych godzin otwarcia. */
function TablePick({ people, setPeople, day, setDay, time, setTime }: { people: number; setPeople: (n: number) => void; day: string; setDay: (d: string) => void; time: string; setTime: (t: string) => void }) {
  const { tx, locale } = useSite();
  const days = useMemo(() => {
    const now = romeParts();
    const base = Date.UTC(now.year, now.month - 1, now.day);
    return Array.from({ length: 21 }, (_, i) => {
      const d = new Date(base + i * 86400000);
      const t = tableTimes(d.getUTCDay());
      const all = [...t.lunch, ...t.dinner].filter((h) => i > 0 || Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) > now.minutes + 45);
      return { iso: d.toISOString().slice(0, 10), d, all };
    }).filter((x) => x.all.length);
  }, []);
  const cur = days.find((x) => x.iso === day);
  const pill = (on: boolean) => `flex-none rounded-[0.8rem] px-3.5 min-h-12 font-bold tabular-nums transition-colors ${on ? "bg-red text-white" : "bg-ink/[0.07] hover:bg-ink/[0.13]"}`;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 pb-1">
      <div className="flex items-center justify-between gap-4">
        <span className="font-bold">{tx("contact.people")}</span>
        <span className="flex items-center gap-2">
          <button type="button" aria-label="-1" disabled={people <= 1} onClick={() => setPeople(people - 1)} className={`${pill(false)} w-12 text-xl`}>−</button>
          <motion.span key={people} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className="big w-14 text-center text-[2rem] tabular-nums">{people}</motion.span>
          <button type="button" aria-label="+1" disabled={people >= 40} onClick={() => setPeople(people + 1)} className={`${pill(false)} w-12 text-xl`}>+</button>
        </span>
      </div>
      <div>
        <span className="font-bold">{tx("contact.when")}</span>
        <div className="noscroll -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1" data-lenis-prevent="">
          {days.map((x) => (
            <button key={x.iso} type="button" aria-pressed={x.iso === day} onClick={() => setDay(x.iso)} className={`${pill(x.iso === day)} grid min-w-14 place-items-center py-1.5 leading-tight`}>
              <span className="text-[0.85rem] font-semibold opacity-80">{new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(x.d)}</span>
              <span className="text-[1.15rem]">{x.d.getUTCDate()}</span>
            </button>
          ))}
        </div>
        {cur && (
          <motion.div key={cur.iso} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-wrap gap-1.5">
            {cur.all.map((h) => (
              <button key={h} type="button" aria-pressed={h === time} onClick={() => setTime(h)} className={pill(h === time)}>{h}</button>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
