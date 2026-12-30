"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSite } from "@/lib/MenuProvider";
import { PREVIEW } from "@/lib/supabaseConfig";
import { Next, Pull } from "./bits";
import CodeBox from "./CodeBox";

/**
 * NEWSLETTER jako kuchenna karteczka: gość odhacza, o czym chce wiedzieć, wpisuje e-mail i kod.
 * Link z e-maila („nie chcę już") prowadzi tutaj i od razu pokazuje jego wybór: /?news=TOKEN#novita
 */
const TOPICS = ["new", "offer", "event", "hours"] as const;
type Topic = (typeof TOPICS)[number];
type Sub = { token: string; email: string; topics: Topic[]; on: boolean };
const KEY = "spabi-news";

export default function News() {
  const { tx, locale, show } = useSite();
  const root = useRef<HTMLElement>(null);
  const [pick, setPick] = useState<Topic[]>(["new", "offer"]);
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"form" | "code" | "in" | "out">("form");
  const [sub, setSub] = useState<Sub | null>(null);
  const [demo, setDemo] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const take = (s: Sub) => {
    setSub(s);
    if (s.topics.length) setPick(s.topics);
    setStep(s.on ? "in" : "out");
    try {
      localStorage.setItem(KEY, s.token);
    } catch {}
  };

  // zapisany gość widzi swój wybór; link z e-maila przewija tu i może od razu wypisać
  useEffect(() => {
    if (PREVIEW) return;
    const q = new URLSearchParams(location.search);
    const link = q.get("news");
    let token = link ?? "";
    try {
      token ||= localStorage.getItem(KEY) ?? "";
    } catch {}
    if (!token) return;
    const stop = link && q.get("stop") === "1";
    void fetch("/api/news", { method: stop ? "PUT" : "GET", headers: { "x-news": token, "content-type": "application/json" }, body: stop ? JSON.stringify({ stop: true }) : undefined })
      .then((r) => r.json())
      .then((j: Sub & { ok: boolean }) => j.ok && take(j))
      .catch(() => {});
    if (!link) return;
    history.replaceState(null, "", location.pathname + location.hash);
    const go = setTimeout(() => window.dispatchEvent(new CustomEvent("spabi-go", { detail: "#novita" })), 2600);
    return () => clearTimeout(go);
  }, []);

  if (!show("news")) return null;

  const call = async (body: Record<string, unknown>, method = "POST") => {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/news", { method, headers: { "content-type": "application/json", ...(sub ? { "x-news": sub.token } : {}) }, body: JSON.stringify({ lang: locale, ...body }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as (Partial<Sub> & { ok: boolean; demo?: string; error?: string }) | null;
    setBusy(false);
    return j ?? { ok: false, error: "net" };
  };
  const flip = (k: Topic) => {
    setErr("");
    setSaved(false);
    setPick((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  };
  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!pick.length) return setErr(tx("news.pick"));
    if (PREVIEW) return setStep("in");
    const j = await call({ email });
    if (!j.ok && j.error !== "wait") return setErr(j.error === "bad-email" ? tx("chat.mailBad") : tx("chat.err"));
    if (j.demo) setDemo(j.demo);
    setStep("code");
  };
  const check = async (code: string) => {
    const j = await call({ email, code, topics: pick });
    if (!j.ok) return false;
    take(j as Sub);
    return true;
  };
  const change = async (body: Record<string, unknown>) => {
    if (PREVIEW) return setStep(body.stop ? "out" : "in");
    if (body.topics && !pick.length) return setErr(tx("news.pick"));
    const j = await call(body, "PUT");
    if (!j.ok) return setErr(tx("chat.err"));
    take(j as Sub);
    setSaved(Boolean(body.topics));
  };
  const dirty = sub && [...pick].sort().join() !== [...sub.topics].sort().join();

  return (
    <section ref={root} id="novita" data-stop className="relative text-white">
      <div className="wrap grid items-center gap-x-[6vw] gap-y-8 pb-[clamp(3rem,7vw,6rem)] pt-[clamp(1rem,3vw,3rem)] lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
        <div>
          <Pull size="clamp(2.6rem, 11.5vw, 6.4rem)" text={tx("news.title")} className="max-w-[10ch] text-pink" to={90} />
          <p className="mt-4 max-w-[34ch] text-[1.1rem]">{tx("news.sub")}</p>
        </div>

        <div className="mx-auto w-full max-w-[27rem]">
          <div className="relative z-10 h-3 rounded-full bg-white/20" />
          <div className="-mt-1.5 overflow-hidden px-3">
            <motion.div layout="size" transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="comanda px-5 pt-7">
              <ul>
                {TOPICS.map((k) => {
                  const on = pick.includes(k) && step !== "out";
                  return (
                    <li key={k} className="border-b border-dashed border-ink/20">
                      <button type="button" role="checkbox" aria-checked={on} disabled={step === "out" || step === "code"} onClick={() => flip(k)} className="group flex min-h-[3.4rem] w-full items-center gap-3.5 text-left text-[1.15rem] font-bold">
                        <svg viewBox="0 0 28 28" className="h-7 w-7 flex-none" fill="none" aria-hidden="true">
                          <rect x="2" y="2" width="24" height="24" rx="7" stroke="currentColor" strokeWidth="2" opacity={on ? 1 : 0.35} />
                          {/* ptaszek kreślony jak długopisem, wychodzi poza kratkę */}
                          <motion.path d="M7 14.5l5 6L25 3.5" stroke="var(--color-red)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.28, ease: "easeOut" }} />
                        </svg>
                        <span className={`transition-opacity duration-300 ${on ? "" : "opacity-80"}`}>{tx(`news.t.${k}`)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="pb-1 pt-5">
                  {step === "form" && (
                    <form onSubmit={send}>
                      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" enterKeyHint="go" placeholder={tx("chat.mail")} aria-label={tx("chat.mail")} className="field" />
                      <button type="submit" disabled={busy} className="btn bitten mt-4 w-full">{tx("news.go")} <Next /></button>
                    </form>
                  )}
                  {step === "code" && <CodeBox email={email} demo={demo} check={check} again={() => { setStep("form"); setDemo(""); }} />}
                  {step === "in" && (
                    <>
                      <p className="text-[1.05rem] font-bold" aria-live="polite">{saved ? tx("news.saved") : tx("news.ok")}</p>
                      {sub && <p className="text-[0.95rem] opacity-70">{sub.email}</p>}
                      {dirty && <button type="button" disabled={busy} onClick={() => change({ topics: pick })} className="btn bitten mt-4 w-full">{tx("news.save")}</button>}
                      <button type="button" disabled={busy} onClick={() => change({ stop: true })} className="mt-3 min-h-11 text-[0.98rem] underline decoration-ink/30 underline-offset-4">{tx("news.stop")}</button>
                    </>
                  )}
                  {step === "out" && (
                    <>
                      <p className="text-[1.05rem] font-bold" aria-live="polite">{tx("news.stopped")}</p>
                      <button type="button" disabled={busy} onClick={() => change({ again: true })} className="btn bitten mt-4 w-full" style={{ "--btn": "var(--color-ink)" } as React.CSSProperties}>{tx("news.again")}</button>
                    </>
                  )}
                  {err && <p role="alert" className="mt-3 font-bold text-red">{err}</p>}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
