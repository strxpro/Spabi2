"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mark } from "@/components/site/Chat";
import { DEMO } from "@/lib/supabaseConfig";
import Assistant from "./Assistant";
import Find from "./Find";
import Menu from "./Menu";
import People from "./People";
import Site from "./Site";
import Today from "./Today";
import { DeskCtx, Icon, inp, main, soft, spring, type Desk, type Goto, type Json } from "./ui";

/** PANEL jak aplikacja w telefonie: pięć ekranów, lupa u góry, asystent na środku. */

const KEY = "spabi-admin-secret";
type Tab = Goto["tab"];
const TABS: [Tab, string][] = [["oggi", "Oggi"], ["menu", "Menù"], ["spabi", "Spabi"], ["persone", "Persone"], ["sito", "Sito"]];
const isTab = (v: string): v is Tab => TABS.some(([t]) => t === v);

export default function App() {
  const [secret, setSecret] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const link = new URLSearchParams(location.search).get("k");
    if (link) history.replaceState(null, "", location.pathname);
    void (async () => {
      if (link) {
        const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ link }) }).catch(() => null);
        const j = (await r?.json().catch(() => null)) as { ok?: boolean; session?: string } | null;
        if (j?.ok && j.session) {
          localStorage.setItem(KEY, j.session);
          return setSecret(j.session);
        }
      }
      setSecret(localStorage.getItem(KEY));
    })();
  }, []);
  if (secret === undefined) return null;
  return (
    <AnimatePresence mode="wait" initial={false}>
      {secret ? (
        <Shell key="in" secret={secret} logout={() => { localStorage.removeItem(KEY); setSecret(null); }} />
      ) : (
        <Login key="out" done={(s) => { localStorage.setItem(KEY, s); setSecret(s); }} />
      )}
    </AnimatePresence>
  );
}

function Login({ done }: { done: (session: string) => void }) {
  const [p, setP] = useState("");
  const [bad, setBad] = useState(0);
  const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!p || busy) return;
    setBusy(true);
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: p }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok?: boolean; session?: string } | null;
    setBusy(false);
    if (j?.ok && j.session) return done(j.session);
    setBad((n) => n + 1);
    setP("");
    navigator.vibrate?.(40);
  };
  return (
    <motion.main exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.25 }} className="grid min-h-[100dvh] place-items-center bg-red px-6 text-white">
      <motion.form key={bad} onSubmit={go} initial={bad ? { x: 0 } : { opacity: 0, y: 30 }} animate={bad ? { x: [0, -12, 10, -7, 4, 0] } : { opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="w-full max-w-[21rem]">
        <Mark className="mx-auto mb-7 h-28 w-28 [--eyes:var(--color-red)]" wink />
        <label className="block">
          <span className="sr-only">Password</span>
          <input type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} placeholder={bad ? "Non è questa, riprova" : "Password"} className={`${inp} !py-4 text-center !text-[1.3rem] text-ink focus:!border-ink`} />
        </label>
        <button type="submit" disabled={!p || busy} className={`${main} mt-3`} style={{ "--btn": "var(--color-ink)" } as React.CSSProperties}>{busy ? "Un attimo…" : "Entra"}</button>
      </motion.form>
    </motion.main>
  );
}

function Shell({ secret, logout }: { secret: string; logout: () => void }) {
  const [tab, setTab] = useState<Tab>("oggi");
  const [dir, setDir] = useState(1);
  const [to, setTo] = useState<Goto & { n: number }>({ tab: "oggi", n: 0 });
  const [unread, setUnread] = useState(0);
  const [find, setFind] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean; n: number } | null>(null);
  const out = useRef(logout);
  useEffect(() => {
    out.current = logout;
  });

  const show = useCallback((g: Goto) => {
    setTab((cur) => {
      setDir(TABS.findIndex(([t]) => t === g.tab) < TABS.findIndex(([t]) => t === cur) ? -1 : 1);
      return g.tab;
    });
    setTo((x) => ({ ...g, n: x.n + 1 }));
    window.scrollTo(0, 0);
    history.replaceState(null, "", `#${g.tab}`);
  }, []);
  useEffect(() => {
    const h = location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isTab(h)) show({ tab: h });
  }, [show]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), msg.bad ? 5200 : 2400);
    return () => clearTimeout(t);
  }, [msg]);

  const desk = useMemo<Desk>(
    () => ({
      secret,
      api: async <T,>(path: string, body?: unknown, method?: string) => {
        const r = await fetch(path, { method: method ?? (body === undefined ? "GET" : "POST"), headers: { "x-admin-secret": secret, ...(body === undefined ? {} : { "content-type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" }).catch(() => null);
        if (r?.status === 401) out.current();
        if (DEMO && r?.ok && body !== undefined) window.dispatchEvent(new Event("spabi-saved"));
        const j = (await r?.json().catch(() => null)) as (T & Json) | null;
        return j ?? ({ ok: false, error: "nessuna connessione" } as T & Json);
      },
      say: (t, bad) => setMsg((m) => ({ t, bad, n: (m?.n ?? 0) + 1 })),
      open: show,
    }),
    [secret, show]
  );

  // demo nie ma bazy: kopię danych trzyma ten telefon
  useEffect(() => {
    if (!DEMO) return;
    let stop: (() => void) | undefined, dead = false;
    void import("./keep").then((m) => {
      if (!dead) stop = m.keep(secret, () => { setTo((x) => ({ ...x, n: x.n + 1 })); desk.say("Ho rimesso le tue modifiche"); });
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, [secret, desk]);

  return (
    <DeskCtx.Provider value={desk}>
      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-[100dvh] bg-dough pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-ink">
        <header className="sticky top-0 z-30 bg-dough pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-[4.4rem] max-w-[44rem] items-center gap-3 px-4">
            <h1 className="big relative min-w-0 flex-1 overflow-hidden py-1 text-[2.2rem]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={tab} initial={{ y: "80%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-80%", opacity: 0 }} transition={soft} className="block">{TABS.find(([t]) => t === tab)![1]}</motion.span>
              </AnimatePresence>
            </h1>
            <button type="button" onClick={() => setFind(true)} aria-label="Cerca" className="grid h-12 w-12 flex-none place-items-center rounded-[0.95rem] bg-white"><Icon n="find" /></button>
          </div>
        </header>
        <div className="mx-auto max-w-[44rem] overflow-x-clip px-4 pt-1">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div key={`${tab}${to.n}`} custom={dir} variants={{ from: (d: number) => ({ opacity: 0, x: d * 44 }), here: { opacity: 1, x: 0 }, gone: (d: number) => ({ opacity: 0, x: d * -44 }) }} initial="from" animate="here" exit="gone" transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
              {tab === "oggi" && <Today onUnread={setUnread} />}
              {tab === "menu" && <Menu start={to.dish} />}
              {tab === "spabi" && <Assistant start={to.ask} />}
              {tab === "persone" && <People start={to.person} onUnread={setUnread} />}
              {tab === "sito" && <Site page={to.page} dish={to.dish} logout={logout} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.main>

      <nav aria-label="Sezioni" className="fixed inset-x-0 bottom-0 z-40 bg-ink pb-[env(safe-area-inset-bottom)] text-white md:bottom-4 md:mx-auto md:w-[30rem] md:rounded-[1.6rem]">
        <div className="mx-auto grid h-[4.4rem] max-w-[34rem] grid-cols-5 items-center px-1.5">
          {TABS.map(([t, l]) => {
            const on = tab === t;
            if (t === "spabi")
              return (
                <button key={t} type="button" aria-label="Spabi, l’assistente" aria-current={on ? "page" : undefined} onClick={() => show({ tab: t })} className="relative mx-auto -mt-7 grid h-[4.3rem] w-[4.3rem] place-items-center rounded-[1.5rem] bg-red ring-[5px] ring-dough transition-transform duration-300 active:scale-90 [--eyes:var(--color-ink)]">
                  <motion.span animate={{ rotate: on ? -8 : 0, scale: on ? 1.12 : 1 }} transition={spring}><Mark className="h-10 w-10" wink={on} /></motion.span>
                </button>
              );
            return (
              <button key={t} type="button" aria-current={on ? "page" : undefined} onClick={() => show({ tab: t })} className="relative flex h-full flex-col items-center justify-center gap-1">
                <motion.span animate={{ y: on ? -1 : 0, scale: on ? 1.08 : 1 }} transition={spring} className={`relative transition-colors duration-200 ${on ? "text-pink" : "text-white/65"}`}>
                  <Icon n={t} />
                  {t === "persone" && unread > 0 && <motion.span key={unread} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} className="absolute -right-2.5 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[0.72rem] font-bold text-white">{unread > 99 ? "99" : unread}</motion.span>}
                </motion.span>
                <span className={`text-[0.78rem] font-bold leading-none transition-colors duration-200 ${on ? "text-white" : "text-white/65"}`}>{l}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <Find open={find} close={() => setFind(false)} />
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(.8rem+env(safe-area-inset-top))] z-[90] flex justify-center px-4">
        <AnimatePresence mode="popLayout">
          {msg && <motion.p key={msg.n} initial={{ y: -40, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0, scale: 0.9 }} transition={spring} className={`max-w-[92vw] rounded-[1rem] px-5 py-3 font-bold text-white shadow-[0_14px_30px_-10px_rgb(33_9_11/0.5)] ${msg.bad ? "bg-red" : "bg-basil"}`}>{msg.t}</motion.p>}
        </AnimatePresence>
      </div>
    </DeskCtx.Provider>
  );
}
