"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ING } from "@/lib/ingredients";
import {
  ALLERGEN_NAMES,
  FROZEN,
  allergenLabel,
  computeAllergens,
  formatAllergens,
  sortAllergens,
} from "@/lib/allergens";
import { euroPrice } from "@/lib/currency";
import { supabase } from "@/lib/supabase";
import SiteEditor, { uploadPhoto } from "@/components/admin/SiteEditor";

/**
 * Pannello di amministrazione SpabiNext — SOLO IN ITALIANO.
 * Password: ORDER_ADMIN_SECRET. Schede:
 *   Statistiche · Ordini · Messaggi · Menu (modifica con traduzione automatica
 *   degli ingredienti in 6 lingue tramite i token di src/lib/ingredients.ts).
 */

/* ---------------- tipi ---------------- */

type OrderLine = { name: string; qty: number; price?: string | null };
type Order = {
  code: string;
  status: string;
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  items: OrderLine[];
  note: string | null;
  note_it: string | null;
  eta_min: number | null;
  created_at: string;
  pickup_at: string | null;
  wants_time: boolean | null;
  lang: string | null;
  device: string | null;
  source: string | null;
  seconds_on_site: number | null;
  user_agent: string | null;
};
type Msg = {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  body: string;
  read: boolean;
  created_at: string;
};
type DbCat = { id: string; title: string; kicker: string | null; footnote: string | null; sort: number };
type DbItem = {
  id: number;
  category_id: string;
  name: string;
  ing: string[] | null;
  price: string | null;
  note: string | null;
  slug: string | null;
  sort: number;
  allergens: number[] | null;
  hidden?: boolean | null;
  photo_url?: string | null;
};
type Stats = {
  ok: boolean;
  limited?: boolean;
  likesTotal?: number;
  topPizzas?: { slug: string; likes: number }[];
  ordersTotal?: number | null;
  ordersPending?: number | null;
  ordersToday?: number | null;
  messagesUnread?: number | null;
};

const STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: "Nuovo", bg: "#f4c420", fg: "#2b130f" },
  preparing: { label: "In preparazione", bg: "#e3701c", fg: "#fff" },
  ready: { label: "Pronto", bg: "#3f8a46", fg: "#fff" },
  done: { label: "Ritirato", bg: "#9b9187", fg: "#fff" },
  cancelled: { label: "Annullato", bg: "#b9241d", fg: "#fff" },
};

const TABS = [
  { id: "stats", label: "Statistiche", icon: "📊" },
  { id: "orders", label: "Ordini", icon: "🧾" },
  { id: "inbox", label: "Messaggi", icon: "💬" },
  { id: "guests", label: "Ospiti", icon: "👥" },
  { id: "menu", label: "Menu", icon: "🍕" },
  { id: "site", label: "Sito", icon: "🎨" },
] as const;

// Dolne menu na telefonie; „Ospiti" jest w nagłówku.
const BOTTOM_NAV = [
  { id: "orders", label: "Ordini", icon: "🧾" },
  { id: "inbox", label: "Messaggi", icon: "💬" },
  { id: "stats", label: "Dashboard", icon: "📊", center: true },
  { id: "menu", label: "Menu", icon: "🍕" },
  { id: "site", label: "Sito", icon: "🎨" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/* ---------------- pagina ---------------- */

/** „Skok" z globalnej wyszukiwarki: zakładka + opcjonalny filtr/kategoria. */
type Jump = { tab: TabId; query?: string; cat?: string; n: number };

export default function AdminPage() {
  const [secret, setSecret] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [tab, setTab] = useState<TabId>("stats");
  const [noService, setNoService] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);
  const [jump, setJump] = useState<Jump | null>(null);
  // Flaga „Ordina & Ritira" ustawiana WYŁĄCZNIE w super panelu /strx.
  // null = jeszcze nie wiadomo; false = cała ścieżka zamówień znika z admina.
  const [ordering, setOrdering] = useState<boolean | null>(null);
  const showOrders = ordering !== false; // dopóki nie wiemy, nie migamy zakładką

  const doJump = useCallback((j: Omit<Jump, "n">) => {
    setTab(j.tab);
    setJump({ ...j, n: Date.now() });
  }, []);

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const r = await fetch(path, {
        ...init,
        headers: { "content-type": "application/json", "x-admin-secret": secret ?? "", ...init?.headers },
        cache: "no-store",
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) {
        localStorage.removeItem("spabi-admin-secret");
        setSecret(null);
        throw new Error("unauthorized");
      }
      if (j?.error === "no-service-key") setNoService(true);
      return { status: r.status, json: j };
    },
    [secret]
  );

  useEffect(() => {
    const s = localStorage.getItem("spabi-admin-secret");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (s) setSecret(s);
  }, []);

  // „Ordina & Ritira" — przełącznik żyje w /strx, admin tylko czyta stan
  useEffect(() => {
    if (!secret) return;
    let active = true;
    fetch("/api/admin/settings", { headers: { "x-admin-secret": secret }, cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (active && j?.ok) setOrdering((j.settings as Record<string, unknown>)?.ordering_enabled === true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [secret]);

  // gdy zamówienia są wyłączone, nie zostawaj na zakładce, której już nie ma
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ordering === false && tab === "orders") setTab("stats");
  }, [ordering, tab]);

  // licznik nieprzeczytanych wiadomości czatu — żywy nawet poza zakładką „Messaggi"
  useEffect(() => {
    if (!secret) return;
    let active = true;
    const poll = () => {
      fetch("/api/admin/chat", { headers: { "x-admin-secret": secret }, cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          if (active && j?.ok) setChatUnread(Number(j.totalUnread) || 0);
        })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 25000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [secret]);

  const tryLogin = async (pwd: string) => {
    setChecking(true);
    setLoginError(null);
    const r = await fetch(`/api/admin/stats`, { headers: { "x-admin-secret": pwd }, cache: "no-store" });
    setChecking(false);
    if (r.status === 401) {
      setLoginError("Password errata.");
      return;
    }
    localStorage.setItem("spabi-admin-secret", pwd);
    setSecret(pwd);
  };

  /* ---------- login ---------- */
  if (!secret) {
    return (
      <main className="grid min-h-screen place-items-center bg-cream-soft px-4">
        <motion.form
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) tryLogin(input.trim());
          }}
          className="grid w-[min(92vw,380px)] gap-4 rounded-[2rem] bg-white/60 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.12)]"
        >
          <div className="text-6xl">🍕</div>
          <h1 className="font-wordmark text-4xl leading-none text-red">SpabiNext</h1>
          <p className="font-poster text-sm uppercase tracking-[0.25em] text-ink/50">Pannello di controllo</p>
          {loginError && <p className="font-poster text-sm text-red">{loginError}</p>}
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Password"
            autoFocus
            className="rounded-full border-2 border-ink/15 bg-white px-5 py-3.5 text-center outline-none focus:border-red"
          />
          <button type="submit" disabled={checking} className="pill px-6 py-3.5 text-base disabled:opacity-60">
            {checking ? "Verifica…" : "Entra"}
          </button>
        </motion.form>
      </main>
    );
  }

  /* ---------- shell ---------- */
  return (
    <main className="min-h-screen bg-cream-soft pb-28 text-ink md:pb-24">
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-cream-soft/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <span className="font-wordmark text-2xl leading-none text-red">SpabiNext</span>
          {/* GLOBALNA WYSZUKIWARKA — wszystko naraz: ordini, menu, ospiti */}
          <div className="hidden min-w-0 flex-1 justify-center md:flex">
            <AdminSearch api={api} onJump={doJump} showOrders={showOrders} />
          </div>
          <div className="flex items-center gap-2">
            {/* Ospiti: na telefonie dostępne z nagłówka (dolne menu ma 5 głównych) */}
            <button
              type="button"
              onClick={() => setTab("guests")}
              aria-label="Ospiti"
              className={`grid h-9 w-9 place-items-center rounded-full border-2 text-lg md:hidden ${
                tab === "guests" ? "border-red bg-red text-cream" : "border-ink/20 text-ink/70"
              }`}
            >
              👥
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("spabi-admin-secret");
                setSecret(null);
              }}
              className="font-poster rounded-full border-2 border-ink/20 px-4 py-1.5 text-sm uppercase tracking-wide hover:border-red hover:text-red"
            >
              Esci
            </button>
          </div>
        </div>
        {/* wyszukiwarka na telefonie — pod logo */}
        <div className="mx-auto max-w-4xl px-4 pb-2 md:hidden">
          <AdminSearch api={api} onJump={doJump} showOrders={showOrders} />
        </div>
        {/* schede (desktop) */}
        <nav className="mx-auto hidden max-w-4xl gap-1 overflow-x-auto px-4 pb-3 md:flex [scrollbar-width:none]">
          {TABS.filter((tb) => showOrders || tb.id !== "orders").map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`font-poster relative shrink-0 rounded-full px-4 py-2 text-sm uppercase tracking-wide transition-colors ${
                tab === tb.id ? "text-cream" : "text-ink/70 hover:text-red"
              }`}
            >
              {tab === tb.id && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-full bg-red"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">
                {tb.icon} {tb.label}
                {tb.id === "inbox" && chatUnread > 0 && (
                  <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-yellow px-1 text-xs font-bold text-ink">
                    {chatUnread}
                  </span>
                )}
              </span>
            </button>
          ))}
        </nav>
      </header>

      {noService && (
        <div className="mx-auto mt-4 max-w-4xl px-4">
          <p className="rounded-2xl bg-yellow px-4 py-3 text-sm">
            ⚠️ <strong>Configurazione incompleta:</strong> aggiungi <code>SUPABASE_SERVICE_ROLE_KEY</code> in{" "}
            <code>.env.local</code> ed esegui la migrazione <code>0002_admin_menu.sql</code> (Supabase → SQL Editor)
            per attivare ordini, messaggi e modifica del menu.
          </p>
        </div>
      )}

      <div className="mx-auto max-w-4xl px-4 pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {tab === "stats" && <StatsTab api={api} onNavigate={setTab} ordering={ordering} />}
            {tab === "orders" && showOrders && <OrdersTab api={api} preset={jump?.tab === "orders" ? jump : null} />}
            {tab === "inbox" && <InboxTab api={api} onUnread={setChatUnread} />}
            {tab === "guests" && <GuestsTab api={api} preset={jump?.tab === "guests" ? jump : null} />}
            {tab === "menu" && <MenuTab api={api} secret={secret} preset={jump?.tab === "menu" ? jump : null} />}
            {tab === "site" && <SiteEditor api={api} secret={secret} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* DOLNE MENU (tylko telefon) — 5 pozycji, środkowa (Dashboard) największa */}
      <nav className="fixed inset-x-0 bottom-0 z-30 md:hidden">
        <div className="mx-auto flex max-w-lg items-end justify-around border-t border-ink/10 bg-cream/95 px-2 pb-[calc(0.35rem+env(safe-area-inset-bottom))] pt-2 backdrop-blur-md">
          {BOTTOM_NAV.filter((b) => showOrders || b.id !== "orders").map((b) => {
            const active = tab === b.id;
            if ("center" in b && b.center) {
              return (
                <motion.button
                  key={b.id}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setTab(b.id)}
                  className="relative -mt-9 flex flex-col items-center"
                >
                  <motion.span
                    animate={{ scale: active ? 1.06 : 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    className={`grid h-16 w-16 place-items-center rounded-full text-2xl shadow-[0_10px_28px_rgba(200,30,20,0.45)] ring-4 ring-cream ${
                      active ? "bg-red text-cream" : "bg-red/90 text-cream"
                    }`}
                  >
                    {b.icon}
                  </motion.span>
                  <span className={`mt-1 font-poster text-[0.6rem] uppercase tracking-wide ${active ? "text-red" : "text-ink/60"}`}>
                    {b.label}
                  </span>
                </motion.button>
              );
            }
            return (
              <motion.button
                key={b.id}
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => setTab(b.id)}
                className="relative flex flex-1 flex-col items-center gap-0.5 py-1"
              >
                <span className={`text-xl transition-opacity ${active ? "opacity-100" : "opacity-55"}`}>{b.icon}</span>
                <span className={`font-poster text-[0.6rem] uppercase tracking-wide ${active ? "font-bold text-red" : "text-ink/60"}`}>
                  {b.label}
                </span>
                {b.id === "inbox" && chatUnread > 0 && (
                  <span className="absolute right-1 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[0.6rem] font-bold text-cream">
                    {chatUnread}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </nav>
    </main>
  );
}

type Api = (path: string, init?: RequestInit) => Promise<{ status: number; json: Record<string, unknown> }>;

/* ---------------- Ricerca globale ---------------- */

type SearchHit = { icon: string; title: string; sub: string; jump: Omit<Jump, "n"> };

const normSearch = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Wyszukiwarka „wszystkiego": zamówienia, pozycje menu, goście.
 *  Dane dociągane raz przy pierwszym użyciu (potem cache w ref). */
type SearchData = { orders: Order[]; items: DbItem[]; cats: DbCat[]; guests: Guest[] };

function AdminSearch({
  api,
  onJump,
  showOrders = true,
}: {
  api: Api;
  onJump: (j: Omit<Jump, "n">) => void;
  /** false = „Ordina & Ritira" wyłączone w /strx → nie szukamy po zamówieniach */
  showOrders?: boolean;
}) {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SearchData | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const ensureData = async () => {
    if (data || loading) return;
    setLoading(true);
    try {
      const [o, m, g] = await Promise.all([
        api("/api/admin/orders"),
        api("/api/admin/menu"),
        api("/api/admin/guests"),
      ]);
      setData({
        orders: o.json.ok ? (o.json.orders as Order[]) : [],
        items: m.json.ok ? (m.json.items as DbItem[]) : [],
        cats: m.json.ok ? (m.json.categories as DbCat[]) : [],
        guests: g.json.ok ? ((g.json.guests as Guest[]) ?? []) : [],
      });
    } finally {
      setLoading(false);
    }
  };

  // zamykaj dropdown po kliknięciu poza
  useEffect(() => {
    if (!focused) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setFocused(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [focused]);

  const hits = useMemo<SearchHit[]>(() => {
    const query = normSearch(q.trim());
    const d = data;
    if (!query || query.length < 2 || !d) return [];
    const out: SearchHit[] = [];

    for (const o of (showOrders ? d.orders : [])) {
      const hay = normSearch(
        [o.code, o.customer_name ?? "", o.phone ?? "", o.email ?? "", (o.items ?? []).map((l) => l.name).join(" ")].join(" ")
      );
      if (hay.includes(query)) {
        out.push({
          icon: "🧾",
          title: `#${o.code} · ${o.customer_name ?? "—"}`,
          sub: `${STATUS[o.status]?.label ?? o.status} · ${new Date(o.created_at).toLocaleDateString("it-IT")}`,
          jump: { tab: "orders", query: o.code },
        });
        if (out.filter((h) => h.icon === "🧾").length >= 5) break;
      }
    }

    let menuCount = 0;
    for (const it of d.items) {
      if (normSearch(it.name).includes(query)) {
        const cat = d.cats.find((c) => c.id === it.category_id);
        out.push({
          icon: "🍕",
          title: it.name,
          sub: `Menu · ${cat?.title ?? it.category_id}${it.price ? ` · € ${it.price}` : ""}`,
          jump: { tab: "menu", cat: it.category_id },
        });
        if (++menuCount >= 5) break;
      }
    }

    let guestCount = 0;
    for (const g of d.guests) {
      if (normSearch([g.name ?? "", g.email ?? "", g.phone ?? ""].join(" ")).includes(query)) {
        out.push({
          icon: "👥",
          title: g.name ?? g.email ?? g.phone ?? "?",
          sub: `Ospite · ${g.orders} ordini`,
          jump: { tab: "guests", query: g.email ?? g.name ?? g.phone ?? "" },
        });
        if (++guestCount >= 3) break;
      }
    }
    return out;
  }, [q, data, showOrders]);

  const open = focused && q.trim().length >= 2;

  return (
    <div ref={rootRef} className="relative w-full max-w-md">
      <div className="flex items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 py-2 transition-all focus-within:border-blue focus-within:shadow-[0_0_0_4px_rgba(43,107,228,0.12)]">
        <span className="text-ink/40">🔎</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => {
            setFocused(true);
            void ensureData();
          }}
          placeholder="Cerca tutto: ordine, pizza, cliente…"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="text-ink/40 hover:text-red">
            ✕
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="admin-scroll absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-80 overflow-y-auto rounded-2xl bg-white py-1 shadow-[0_18px_50px_rgba(43,19,15,0.25)] ring-1 ring-ink/10"
          >
            {loading && <p className="px-4 py-3 text-sm text-ink/40">Carico…</p>}
            {!loading && hits.length === 0 && <p className="px-4 py-3 text-sm text-ink/40">Nessun risultato.</p>}
            {hits.map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onJump(h.jump);
                  setFocused(false);
                  setQ("");
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-blue-soft"
              >
                <span className="text-lg">{h.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{h.title}</span>
                  <span className="block truncate text-xs text-ink/50">{h.sub}</span>
                </span>
                <span aria-hidden="true" className="text-ink/30">›</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- Statistiche ---------------- */

/** Ceny w bazie to stringi typu „9,50" — parsowanie na liczbę (0 gdy brak). */
function parsePrice(p?: string | null): number {
  if (!p) return 0;
  const n = Number(String(p).replace(/[^0-9,.]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
function orderTotal(o: Order): number {
  return (o.items ?? []).reduce((s, l) => s + parsePrice(l.price) * (l.qty || 1), 0);
}

function StatsTab({
  api,
  onNavigate,
  ordering,
}: {
  api: Api;
  onNavigate: (t: TabId) => void;
  /** „Ordina & Ritira" z /strx: null = ładowanie, false = zamówienia poza adminem */
  ordering: boolean | null;
}) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const showOrders = ordering !== false;

  useEffect(() => {
    api("/api/admin/stats").then(({ json }) => setStats(json as Stats)).catch(() => {});
    api("/api/admin/orders")
      .then(({ json }) => {
        if (json.ok) setOrders(json.orders as Order[]);
      })
      .catch(() => {});
  }, [api]);

  // Ostatnie 7 dni: zamówienia/dzień + przychód (bez anulowanych)
  const week = useMemo(() => {
    const days: { key: number; label: string; count: number; revenue: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      days.push({
        key: d.getTime(),
        label: d.toLocaleDateString("it-IT", { weekday: "short" }),
        count: 0,
        revenue: 0,
      });
    }
    for (const o of orders ?? []) {
      if (o.status === "cancelled") continue;
      const t = startOfDay(new Date(o.created_at)).getTime();
      const day = days.find((x) => x.key === t);
      if (day) {
        day.count += 1;
        day.revenue += orderTotal(o);
      }
    }
    const count7 = days.reduce((s, d) => s + d.count, 0);
    const revenue7 = days.reduce((s, d) => s + d.revenue, 0);
    return {
      days,
      max: Math.max(1, ...days.map((d) => d.count)),
      count7,
      revenueToday: days[6]?.revenue ?? 0,
      avgReceipt: count7 > 0 ? revenue7 / count7 : 0,
    };
  }, [orders]);

  const eur = (v: number) => `€ ${v.toFixed(2).replace(".", ",")}`;

  const card = "block w-full text-left rounded-3xl bg-white/60 p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)]";
  const num = "font-display text-4xl leading-none text-red";
  const lbl = "font-poster mt-1 text-xs uppercase tracking-[0.2em] text-ink/50";

  return (
    <section className="grid gap-4">
      {/* ─── ORDINA & RITIRA — SOLO STATO, senza interruttore ───────────────
          L'interruttore vive nel super pannello dello sviluppatore (/strx):
          se lì è spento, qui non compare nulla (niente scheda, niente „Ordini").
          Così il ristorante non può disattivarsi gli ordini per sbaglio. */}
      {ordering === true && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-green-700/30 bg-green-700/10 p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
        >
          <div className="min-w-0">
            <p className="font-display text-2xl leading-none text-ink">🛵 Ordina &amp; Ritira</p>
            <p className="font-poster mt-1.5 text-xs uppercase tracking-[0.15em] text-ink/55">
              ATTIVO — i clienti possono ordinare dal sito
            </p>
          </div>
          <span className="font-poster shrink-0 rounded-full bg-green-700 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white">
            ● ON
          </span>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {([
          ...(showOrders
            ? [
                { v: stats?.ordersToday, l: "Ordini oggi", to: "orders" as TabId },
                { v: stats?.ordersPending, l: "Ordini in corso", to: "orders" as TabId },
              ]
            : []),
          { v: stats?.messagesUnread, l: "Messaggi da leggere", to: "inbox" as TabId },
        ]).map((c, i) => (
          <motion.button
            key={c.l}
            type="button"
            onClick={() => onNavigate(c.to)}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: i * 0.07 }}
            whileHover={{ y: -4, boxShadow: "0 16px 40px rgba(0,0,0,0.1)" }}
            whileTap={{ scale: 0.97 }}
            className={`${card} group relative overflow-hidden`}
          >
            <span className="pointer-events-none absolute right-3 top-3 text-ink/20 transition-transform group-hover:translate-x-0.5">›</span>
            <motion.p
              className={num}
              key={String(c.v)}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 18, delay: i * 0.07 + 0.1 }}
            >
              {c.v ?? "—"}
            </motion.p>
            <p className={lbl}>{c.l}</p>
          </motion.button>
        ))}
      </div>

      {/* KPI finansowe — niebieskie akcenty (tylko gdy zamówienia są włączone) */}
      {showOrders && (
      <div className="grid grid-cols-3 gap-4">
        {([
          { v: eur(week.revenueToday), l: "Incasso oggi" },
          { v: eur(week.avgReceipt), l: "Scontrino medio (7g)" },
          { v: String(week.count7), l: "Ordini (7 giorni)" },
        ]).map((c, i) => (
          <motion.div
            key={c.l}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.25 + i * 0.07 }}
            className={card}
          >
            <p className="font-display text-2xl leading-none text-blue md:text-3xl">
              {orders === null ? "—" : c.v}
            </p>
            <p className={lbl}>{c.l}</p>
          </motion.div>
        ))}
      </div>
      )}

      {/* Wykres: zamówienia negli ultimi 7 giorni */}
      {showOrders && (
      <div className={card}>
        <p className="font-poster mb-3 text-sm uppercase tracking-[0.2em] text-ink/50">
          📈 Ordini — ultimi 7 giorni
        </p>
        {orders === null ? (
          <div className="h-32 animate-pulse rounded-2xl bg-ink/5" />
        ) : (
          <div className="flex h-36 items-stretch gap-2 md:gap-3">
            {week.days.map((d, i) => (
              <div key={d.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className="font-poster text-xs text-blue-deep">{d.count || ""}</span>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(3, (d.count / week.max) * 68)}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 + i * 0.06 }}
                  title={`${d.count} ordini · ${eur(d.revenue)}`}
                  className={`w-full max-w-10 rounded-t-xl ${
                    i === 6 ? "bg-blue" : "bg-blue/35"
                  }`}
                />
                <span className={`font-poster text-[0.65rem] uppercase ${i === 6 ? "text-blue" : "text-ink/40"}`}>
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      <MissingAllergens api={api} onOpen={() => onNavigate("menu")} />
    </section>
  );
}

/** Dania bez żadnego alergenu: gość widzi przy nich „chiedete al personale", więc warto je uzupełnić. */
function MissingAllergens({ api, onOpen }: { api: Api; onOpen: () => void }) {
  const [names, setNames] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    api("/api/admin/menu")
      .then(({ json }) => {
        if (!live || !json.ok) return;
        const drinks = /^(bevande|aperitivi|amari|caffetteria|aggiunte|sostituzioni)/;
        setNames(
          (json.items as DbItem[])
            .filter((i) => !drinks.test(i.category_id) && !(i.allergens?.length || computeAllergens({ name: i.name, ing: i.ing, categoryId: i.category_id }).length))
            .map((i) => i.name)
        );
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [api]);
  if (!names?.length) return null;
  return (
    <div className="rounded-3xl bg-pink p-5">
      <p className="font-display text-2xl">Allergeni da completare</p>
      <p className="mt-1.5">Per questi piatti la carta non indica nessun allergene. Sul sito c&apos;è scritto di chiedere al personale.</p>
      <p className="mt-2 font-bold">{names.join(", ")}</p>
      <button type="button" onClick={onOpen} className="pill mt-4 px-5 py-2.5">Apri il menu</button>
    </div>
  );
}

/* ---------------- Ordini ---------------- */

/** Mały skuter „w ruchu" — feedback akcji w adminie. */
function AdminScooter() {
  return (
    <span className="relative inline-flex h-5 w-12 items-center overflow-hidden align-middle">
      <motion.span
        className="absolute text-lg leading-none"
        animate={{ x: ["-150%", "150%"] }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      >
        🛵
      </motion.span>
    </span>
  );
}

type DateKey = "all" | "today" | "yesterday" | "week" | "month" | "custom";
const DATE_LABELS: Record<DateKey, string> = {
  all: "Tutti",
  today: "Oggi",
  yesterday: "Ieri",
  week: "Settimana",
  month: "Mese",
  custom: "Personalizzato",
};

function startOfDay(x: Date) {
  const y = new Date(x);
  y.setHours(0, 0, 0, 0);
  return y;
}
function inDateRange(iso: string, key: DateKey, from: string, to: string): boolean {
  if (key === "all") return true;
  const d = new Date(iso);
  const now = new Date();
  if (key === "today") return startOfDay(d).getTime() === startOfDay(now).getTime();
  if (key === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return startOfDay(d).getTime() === startOfDay(y).getTime();
  }
  if (key === "week") {
    const w = new Date(now);
    w.setDate(w.getDate() - 7);
    return d >= w;
  }
  if (key === "month") {
    const m = new Date(now);
    m.setMonth(m.getMonth() - 1);
    return d >= m;
  }
  if (key === "custom") {
    if (from && d < startOfDay(new Date(from))) return false;
    if (to) {
      const t = startOfDay(new Date(to));
      t.setHours(23, 59, 59, 999);
      if (d > t) return false;
    }
    return true;
  }
  return true;
}

/** Dwutonowy „ding" (WebAudio) — powiadomienie o nowym zamówieniu. */
function playDing() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const tone = (freq: number, at: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + 0.55);
    };
    tone(880, 0);
    tone(1318, 0.13);
    setTimeout(() => void ctx.close(), 1400);
  } catch {}
}

function OrdersTab({ api, preset }: { api: Api; preset?: Jump | null }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dateKey, setDateKey] = useState<DateKey>("all");
  const [statusKey, setStatusKey] = useState<string>("all");

  // skok z globalnej wyszukiwarki → ustaw filtr na wskazane zamówienie
  useEffect(() => {
    if (!preset?.query) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setQuery(preset.query);
    setDateKey("all");
    setStatusKey("all");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [preset?.n, preset?.query]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<Order | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [msgText, setMsgText] = useState("");
  const [msgBusy, setMsgBusy] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  // dźwięk nowego zamówienia (przełączany dzwoneczkiem, zapamiętany w localStorage)
  const [sound, setSound] = useState(true);
  const knownCodes = useRef<Set<string> | null>(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem("spabi-admin-sound");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (s !== null) setSound(s === "1");
    } catch {}
  }, []);
  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try {
      localStorage.setItem("spabi-admin-sound", next ? "1" : "0");
    } catch {}
  };

  // load PRZED funkcjami, które go wołają — inaczej React Compiler pomija
  // optymalizację komponentu (odwołanie przed deklaracją).
  const load = useCallback(() => {
    api("/api/admin/orders")
      .then(({ json }) => {
        if (json.ok) {
          setOrders(json.orders as Order[]);
          setErr(null);
        } else {
          setOrders([]);
          setErr(String(json.error ?? "Errore"));
        }
      })
      .catch(() => setOrders([]));
  }, [api]);

  const sendMessage = async (email: string | null) => {
    if (!email || !msgText.trim() || msgBusy) return;
    setMsgBusy(true);
    const { json } = await api("/api/admin/chat", { method: "POST", body: JSON.stringify({ email, text: msgText.trim() }) });
    setMsgBusy(false);
    if (json.ok) {
      setMsgText("");
      setMsgSent(true);
      setTimeout(() => setMsgSent(false), 2500);
    }
  };

  const blockCustomer = async (o: Order) => {
    if (!o.email && !o.phone) return;
    if (!window.confirm(`Bloccare ${o.customer_name || o.email || o.phone}?`)) return;
    await api("/api/admin/guests", {
      method: "POST",
      body: JSON.stringify({ action: "block", email: o.email, phone: o.phone, name: o.customer_name }),
    });
    window.alert("Cliente bloccato. Lo trovi in Ospiti → Bloccati.");
  };

  const deleteOrder = async (code: string) => {
    if (!window.confirm(`Eliminare definitivamente l'ordine #${code}? Non si può annullare.`)) return;
    await api("/api/admin/orders", { method: "POST", body: JSON.stringify({ action: "delete", code }) });
    setExpanded(null);
    load();
  };

  // dzwoneczek: nowy, nieznany kod ze statusem „pending" → ding
  useEffect(() => {
    if (!orders) return;
    const prev = knownCodes.current;
    if (prev && sound) {
      const isNew = orders.some((o) => o.status === "pending" && !prev.has(o.code));
      if (isNew) playDing();
    }
    knownCodes.current = new Set(orders.map((o) => o.code));
  }, [orders, sound]);

  useEffect(() => {
    load();
    // fallback: wolniejszy polling gdyby realtime był niedostępny
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [load]);

  // REALTIME: nasłuch sygnałów zmian (INSERT/UPDATE na orders → order_signals)
  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    const ch = sb
      .channel("admin-orders-rt")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "order_signals" }, () => load())
      .subscribe();
    return () => {
      void sb.removeChannel(ch);
    };
  }, [load]);

  // odśwież natychmiast po powrocie na kartę
  useEffect(() => {
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [load]);

  const setStatus = async (code: string, status: string) => {
    setBusyCode(code);
    await api("/api/order/status", { method: "POST", body: JSON.stringify({ code, status }) });
    await new Promise((r) => setTimeout(r, 300));
    load();
    setBusyCode(null);
  };

  // najpierw zakres dat (liczniki chipów), potem status i tekst
  const dateFiltered = useMemo(
    () => (orders ?? []).filter((o) => inDateRange(o.created_at, dateKey, from, to)),
    [orders, dateKey, from, to]
  );
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: dateFiltered.length };
    for (const o of dateFiltered) counts[o.status] = (counts[o.status] ?? 0) + 1;
    return counts;
  }, [dateFiltered]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dateFiltered.filter((o) => {
      if (statusKey !== "all" && o.status !== statusKey) return false;
      if (!q) return true;
      const hay = [
        o.code,
        o.customer_name ?? "",
        o.phone ?? "",
        o.email ?? "",
        o.note ?? "",
        (o.items ?? []).map((l) => l.name).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [dateFiltered, query, statusKey]);

  // eksport przefiltrowanych zamówień do CSV (średnik — Excel IT/PL)
  const exportCsv = () => {
    const rows = [
      ["Codice", "Stato", "Creato", "Cliente", "Telefono", "Email", "Articoli", "Totale €", "Nota"],
      ...filtered.map((o) => [
        o.code,
        STATUS[o.status]?.label ?? o.status,
        new Date(o.created_at).toLocaleString("it-IT"),
        o.customer_name ?? "",
        o.phone ?? "",
        o.email ?? "",
        (o.items ?? []).map((l) => `${l.qty}x ${l.name}`).join(" | "),
        orderTotal(o).toFixed(2).replace(".", ","),
        (o.note_it || o.note || "").replaceAll("\n", " "),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(";"))
      .join("\r\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ordini-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section className="grid gap-3">
      {/* PASEK STAŁY: tytuł + szukaj + filtr — zostaje w miejscu, scrollują się tylko zamówienia */}
      <div className="sticky top-14 z-10 -mx-4 grid gap-2 border-b border-ink/5 bg-cream/95 px-4 pb-3 pt-1 backdrop-blur-md md:top-24">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-3xl text-red">Ordini</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              title={sound ? "Suono nuovo ordine: attivo" : "Suono nuovo ordine: spento"}
              aria-pressed={sound}
              className={`grid h-9 w-9 place-items-center rounded-full border-2 text-base transition-colors ${
                sound ? "border-blue/40 bg-blue-soft" : "border-ink/20 opacity-60"
              }`}
            >
              {sound ? "🔔" : "🔕"}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              title="Esporta gli ordini filtrati in CSV (Excel)"
              className="font-poster rounded-full border-2 border-blue/40 px-4 py-1.5 text-sm uppercase text-blue hover:bg-blue hover:text-cream"
            >
              ⬇ CSV
            </button>
            <button
              type="button"
              onClick={load}
              className="font-poster rounded-full border-2 border-ink/20 px-4 py-1.5 text-sm uppercase hover:border-red hover:text-red"
            >
              Aggiorna
            </button>
          </div>
        </div>

        {/* ricerca + filtro data */}
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 py-2 transition-shadow focus-within:border-ink/25 focus-within:shadow-[0_0_0_4px_rgba(0,0,0,0.05)]">
            <span className="text-ink/40">🔎</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca: #codice, nome, telefono, email, pizza…"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-ink/40 hover:text-red">
                ✕
              </button>
            )}
          </div>
          <select
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value as DateKey)}
            className="rounded-full border-2 border-ink/15 bg-white px-4 py-2 text-sm outline-none focus:border-ink/30"
          >
            {(Object.keys(DATE_LABELS) as DateKey[]).map((k) => (
              <option key={k} value={k}>
                {DATE_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        {dateKey === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-full border-2 border-ink/15 bg-white px-3 py-1.5 text-sm outline-none focus:border-ink/30" />
            <span className="text-ink/40">→</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-full border-2 border-ink/15 bg-white px-3 py-1.5 text-sm outline-none focus:border-ink/30" />
          </div>
        )}

        {/* chipy statusów z licznikami — szybki filtr */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [touch-action:pan-x] [overscroll-behavior-x:contain]">
          {["all", ...Object.keys(STATUS)].map((k) => {
            const active = statusKey === k;
            const count = statusCounts[k] ?? 0;
            const label = k === "all" ? "Tutti" : STATUS[k].label;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setStatusKey(k)}
                className={`font-poster flex shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs uppercase tracking-wide transition-colors ${
                  active ? "border-ink bg-ink text-cream" : "border-ink/15 text-ink/60 hover:border-ink/40"
                }`}
              >
                {k !== "all" && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ background: STATUS[k].bg }}
                  />
                )}
                {label}
                <span className={active ? "text-cream/70" : "text-ink/40"}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {err && <p className="text-sm text-red">{err}</p>}

      {/* skeleton podczas ładowania */}
      {orders === null &&
        [0, 1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse rounded-3xl bg-white/50 p-4">
            <div className="mb-3 h-6 w-32 rounded-full bg-ink/10" />
            <div className="mb-2 h-4 w-3/4 rounded-full bg-ink/10" />
            <div className="h-4 w-1/2 rounded-full bg-ink/10" />
          </div>
        ))}

      {orders !== null && filtered.length === 0 && !err && (
        <p className="text-sm text-ink/50">Nessun ordine.</p>
      )}

      <AnimatePresence initial={false} mode="popLayout">
      {filtered.map((o, idx) => {
        const st = STATUS[o.status] ?? STATUS.pending;
        const busy = busyCode === o.code;
        return (
          <motion.article
            key={o.code}
            layout
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: Math.min(idx, 8) * 0.04 }}
            whileHover={{ y: -3, boxShadow: "0 16px 40px rgba(0,0,0,0.12)" }}
            className="rounded-3xl bg-white/60 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          >
            {/* riga 1: codice + stato + azioni */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <strong className="font-display text-2xl leading-none text-red">#{o.code}</strong>
              <motion.span
                key={o.status}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 20 }}
                className="font-poster rounded-full px-3 py-0.5 text-xs uppercase leading-relaxed"
                style={{ background: st.bg, color: st.fg }}
              >
                {st.label}
              </motion.span>
              {o.wants_time && o.pickup_at && (
                <span className="font-poster rounded-full bg-ink/10 px-2 py-0.5 text-xs text-ink/70">
                  🕒 {new Date(o.pickup_at).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
              {o.eta_min != null && <span className="text-xs text-ink/50">~{o.eta_min} min</span>}
              <button
                type="button"
                onClick={() => setEditing(o)}
                title="Modifica"
                className="ml-auto grid h-8 w-8 place-items-center rounded-full border-2 border-ink/15 text-ink/50 hover:border-red hover:text-red"
              >
                ✎
              </button>
            </div>

            {/* pozycje */}
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {(o.items ?? []).map((l, i) => (
                <li key={i} className="whitespace-nowrap">
                  <b>{l.qty}×</b> {l.name}
                </li>
              ))}
            </ul>

            {/* meta */}
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink/60">
              {o.customer_name && <span className="break-words">{o.customer_name}</span>}
              {o.phone && <a href={`tel:${o.phone}`} className="text-red">{o.phone}</a>}
              <span>{new Date(o.created_at).toLocaleString("it-IT")}</span>
            </div>
            {(o.note_it || o.note) && (
              <p className="mt-1 whitespace-pre-line break-words text-xs italic text-ink/60">„{o.note_it || o.note}”</p>
            )}

            {/* azioni stato */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {busy && <AdminScooter />}
              {o.status === "pending" && (
                <button type="button" disabled={busy} onClick={() => setStatus(o.code, "preparing")} className="font-poster rounded-full bg-[#e3701c] px-4 py-1.5 text-sm uppercase text-white disabled:opacity-40">
                  In preparazione
                </button>
              )}
              {(o.status === "pending" || o.status === "preparing") && (
                <button type="button" disabled={busy} onClick={() => setStatus(o.code, "ready")} className="font-poster rounded-full bg-[#3f8a46] px-4 py-1.5 text-sm uppercase text-white disabled:opacity-40">
                  Segna pronto
                </button>
              )}
              {o.status === "ready" && (
                <button type="button" disabled={busy} onClick={() => setStatus(o.code, "done")} className="font-poster rounded-full bg-ink/70 px-4 py-1.5 text-sm uppercase text-white disabled:opacity-40">
                  Ritirato
                </button>
              )}
              {o.status !== "cancelled" && o.status !== "done" && (
                <button type="button" disabled={busy} onClick={() => setStatus(o.code, "cancelled")} className="font-poster rounded-full border-2 border-ink/20 px-4 py-1.5 text-sm uppercase text-ink/60 hover:border-red hover:text-red disabled:opacity-40">
                  Annulla
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setExpanded((c) => (c === o.code ? null : o.code));
                  setMsgText("");
                  setMsgSent(false);
                }}
                className="font-poster ml-auto rounded-full px-3 py-1.5 text-xs uppercase tracking-wide text-ink/50 hover:text-red"
              >
                {expanded === o.code ? "Nascondi ▲" : "Dettagli ▾"}
              </button>
            </div>

            {/* PANEL SZCZEGÓŁÓW — dane o kliencie */}
            <AnimatePresence initial={false}>
              {expanded === o.code && (
                <motion.div
                  key="det"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 grid gap-2 rounded-2xl bg-cream/70 p-3 text-xs text-ink/70 sm:grid-cols-2">
                    <span>📱 Dispositivo: <b className="text-ink">{o.device ?? "—"}</b></span>
                    <span>🔗 Provenienza: <b className="text-ink">{o.source ?? "—"}</b></span>
                    <span>⏱️ Tempo sul sito: <b className="text-ink">{o.seconds_on_site != null ? `${Math.floor(o.seconds_on_site / 60)}m ${o.seconds_on_site % 60}s` : "—"}</b></span>
                    <span>🌐 Lingua: <b className="text-ink uppercase">{o.lang ?? "—"}</b></span>
                    {o.email && <span className="sm:col-span-2">✉️ {o.email}</span>}
                    {o.user_agent && <span className="sm:col-span-2 break-words text-ink/40">{o.user_agent}</span>}
                  </div>

                  {/* wyślij wiadomość do klienta wprost z zamówienia (mail + czat) */}
                  {o.email && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 rounded-2xl border-2 border-ink/15 bg-white px-3 py-2 focus-within:border-ink/25">
                        <span className="text-ink/40">✉️</span>
                        <input
                          value={expanded === o.code ? msgText : ""}
                          onChange={(e) => setMsgText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void sendMessage(o.email);
                            }
                          }}
                          placeholder="Scrivi al cliente (in italiano)…"
                          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => sendMessage(o.email)}
                          disabled={msgBusy || !msgText.trim()}
                          className="font-poster shrink-0 rounded-full bg-red px-4 py-1.5 text-xs uppercase tracking-wide text-cream disabled:opacity-40"
                        >
                          {msgBusy ? <AdminScooter /> : msgSent ? "Inviato ✓" : "Invia"}
                        </button>
                      </div>
                      <p className="mt-1 text-[0.65rem] text-ink/40">Il cliente riceve l&apos;email nella sua lingua; la conversazione appare in Messaggi → Chat.</p>
                    </div>
                  )}

                  {/* akcje zaawansowane: blokada klienta / usunięcie zamówienia */}
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
                    {(o.email || o.phone) && (
                      <button
                        type="button"
                        onClick={() => blockCustomer(o)}
                        className="font-poster rounded-full border-2 border-ink/20 px-3 py-1.5 text-xs uppercase tracking-wide text-ink/60 hover:border-ink hover:text-ink"
                      >
                        🚫 Blocca cliente
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteOrder(o.code)}
                      className="font-poster rounded-full border-2 border-red/40 px-3 py-1.5 text-xs uppercase tracking-wide text-red hover:bg-red hover:text-cream"
                    >
                      🗑️ Elimina ordine
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.article>
        );
      })}
      </AnimatePresence>

      {/* MODALE edycji */}
      <AnimatePresence>
        {editing && (
          <OrderEditModal
            key="edit"
            order={editing}
            api={api}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              load();
            }}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

/* ---------------- Modale modifica ordine ---------------- */

function OrderEditModal({
  order,
  api,
  onClose,
  onSaved,
}: {
  order: Order;
  api: Api;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(order.customer_name ?? "");
  const [phone, setPhone] = useState(order.phone ?? "");
  const [eta, setEta] = useState(order.eta_min != null ? String(order.eta_min) : "");
  const [note, setNote] = useState(order.note ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await api("/api/admin/orders", {
      method: "POST",
      body: JSON.stringify({
        code: order.code,
        patch: {
          customer_name: name.trim() || null,
          phone: phone.trim() || null,
          eta_min: eta.trim() ? Number(eta) : null,
          note: note.trim() || null,
        },
      }),
    });
    setSaving(false);
    onSaved();
  };

  return (
    <>
      <motion.div key="bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-ink/50" />
      <motion.div
        key="modal"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-[2rem] bg-cream p-5 shadow-[0_-12px_44px_rgba(0,0,0,0.3)] md:inset-x-auto md:left-1/2 md:w-[34rem] md:-translate-x-1/2"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink/20" />
        <h3 className="font-display mb-4 text-2xl text-red">Modifica ordine #{order.code}</h3>
        <div className="grid gap-3">
          <label className="grid gap-1">
            <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Nome</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-2xl border-2 border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-red" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1">
              <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Telefono</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-2xl border-2 border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-red" />
            </label>
            <label className="grid gap-1">
              <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Tempo (min)</span>
              <input value={eta} onChange={(e) => setEta(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="rounded-2xl border-2 border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-red" />
            </label>
          </div>
          <label className="grid gap-1">
            <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Nota</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="resize-none rounded-2xl border-2 border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-red" />
          </label>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-full border-2 border-ink/20 px-4 py-3 font-poster text-sm uppercase tracking-wide text-ink">
              Annulla
            </button>
            <button type="button" onClick={save} disabled={saving} className="flex-1 rounded-full bg-red px-4 py-3 font-poster text-sm uppercase tracking-wide text-cream disabled:opacity-40">
              {saving ? <AdminScooter /> : "Salva"}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

/* ---------------- Messaggi ---------------- */

function MessagesTab({ api }: { api: Api }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    api("/api/admin/messages")
      .then(({ json }) => {
        if (json.ok) {
          setMsgs(json.messages as Msg[]);
          setErr(null);
        } else setErr(String(json.error ?? "Errore"));
      })
      .catch(() => {});
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (action: string, id: number) => {
    await api("/api/admin/messages", { method: "POST", body: JSON.stringify({ action, id }) });
    load();
  };

  return (
    <section className="grid gap-3">
      <h2 className="font-display text-3xl text-red">Messaggi</h2>
      {err && <p className="text-sm text-red">{err === "no-service-key" ? "Configura la chiave service_role." : err}</p>}
      {msgs.length === 0 && !err && <p className="text-sm text-ink/50">Nessun messaggio.</p>}
      <AnimatePresence initial={false} mode="popLayout">
      {msgs.map((m, i) => (
        <motion.article
          key={m.id}
          layout
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 8) * 0.04 }}
          whileHover={{ y: -3, boxShadow: "0 16px 40px rgba(0,0,0,0.1)" }}
          className={`rounded-3xl p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] ${m.read ? "bg-white/40 opacity-70" : "bg-white/70"}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-poster text-sm uppercase tracking-wide">
              {!m.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-red" />}
              {m.name ?? "Anonimo"}
              {m.email && <span className="ml-2 normal-case text-ink/50">{m.email}</span>}
              {m.phone && <a href={`tel:${m.phone}`} className="ml-2 text-red">{m.phone}</a>}
            </p>
            <span className="text-xs text-ink/50">{new Date(m.created_at).toLocaleString("it-IT")}</span>
          </div>
          <p className="mt-2 text-sm">{m.body}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => act(m.read ? "unread" : "read", m.id)}
              className="font-poster rounded-full border-2 border-ink/20 px-3 py-1 text-xs uppercase hover:border-red hover:text-red"
            >
              {m.read ? "Segna da leggere" : "Segna letto"}
            </button>
            <button
              type="button"
              onClick={() => act("delete", m.id)}
              className="font-poster rounded-full border-2 border-red/40 px-3 py-1 text-xs uppercase text-red hover:bg-red hover:text-cream"
            >
              Elimina
            </button>
          </div>
        </motion.article>
      ))}
      </AnimatePresence>
    </section>
  );
}

/* ---------------- Chat (posta clienti) ---------------- */

type ChatConv = {
  id: number;
  email: string;
  customer_name: string | null;
  lang: string;
  code: string | null;
  last_message_at: string;
  unread: number;
};
type ChatMsg = {
  id: number;
  direction: "in" | "out";
  body_original: string;
  body_it: string;
  read: boolean;
  created_at: string;
};

function ChatTab({ api, onUnread }: { api: Api; onUnread: (n: number) => void }) {
  const [convos, setConvos] = useState<ChatConv[]>([]);
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadConvos = useCallback(() => {
    api("/api/admin/chat")
      .then(({ json }) => {
        if (json.ok) {
          setConvos(json.conversations as ChatConv[]);
          onUnread(Number(json.totalUnread) || 0);
        }
      })
      .catch(() => {});
  }, [api, onUnread]);

  const loadMessages = useCallback(
    (email: string) => {
      api(`/api/admin/chat?email=${encodeURIComponent(email)}`)
        .then(({ json }) => {
          if (json.ok) setMessages((json.messages as ChatMsg[]) ?? []);
        })
        .catch(() => {});
    },
    [api]
  );

  useEffect(() => {
    loadConvos();
  }, [loadConvos]);

  // realtime: nowy sygnał → odśwież listę i aktywną rozmowę
  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    const ch = sb
      .channel("admin-chat-rt")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_signals" }, () => {
        loadConvos();
        if (activeEmail) loadMessages(activeEmail);
      })
      .subscribe();
    return () => {
      void sb.removeChannel(ch);
    };
  }, [loadConvos, loadMessages, activeEmail]);

  const openConv = async (email: string) => {
    setActiveEmail(email);
    loadMessages(email);
    await api("/api/admin/chat/mark-read", { method: "POST", body: JSON.stringify({ email }) }).catch(() => {});
    setConvos((cur) => cur.map((c) => (c.email === email ? { ...c, unread: 0 } : c)));
    onUnread(convos.reduce((s, c) => s + (c.email === email ? 0 : c.unread), 0));
  };

  const send = async () => {
    if (!activeEmail || !input.trim() || sending) return;
    setSending(true);
    setErr(null);
    const text = input.trim();
    try {
      const { status, json } = await api("/api/admin/chat", {
        method: "POST",
        body: JSON.stringify({ email: activeEmail, text }),
      });
      if (json.ok) {
        setInput("");
        setMessages((cur) => [...cur, json.message as ChatMsg]);
        loadConvos();
      } else {
        setErr(status === 502 ? "Errore di traduzione, riprova." : "Invio non riuscito.");
      }
    } catch {
      setErr("Invio non riuscito.");
    } finally {
      setSending(false);
    }
  };

  const active = convos.find((c) => c.email === activeEmail) || null;
  const fmt = (iso: string) => new Date(iso).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const initials = (c: ChatConv) => (c.customer_name || c.email).slice(0, 2).toUpperCase();

  return (
    <section className="grid gap-3 md:grid-cols-[320px_1fr]">
      {/* LISTA ROZMÓW */}
      <div className={`${activeEmail ? "hidden md:block" : "block"} rounded-3xl bg-white/60 p-2 shadow-[0_8px_24px_rgba(0,0,0,0.06)]`}>
        <h2 className="font-display px-2 py-2 text-2xl text-red">Chat</h2>
        {convos.length === 0 && <p className="px-2 py-4 text-sm text-ink/50">Nessuna conversazione.</p>}
        <ul className="max-h-[70vh] overflow-y-auto">
          {convos.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => openConv(c.email)}
                className={`flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors ${
                  activeEmail === c.email ? "bg-red/10" : "hover:bg-ink/5"
                }`}
              >
                <span className="font-poster grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red text-sm text-cream">
                  {initials(c)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display truncate text-lg text-ink">{c.customer_name || c.email}</span>
                    {c.unread > 0 && (
                      <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red px-1 text-xs text-cream">
                        {c.unread}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-ink/50">
                    {c.code ? `#${c.code} · ` : ""}
                    {fmt(c.last_message_at)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* OKNO ROZMOWY */}
      <div className={`${activeEmail ? "block" : "hidden md:block"} flex min-h-[60vh] flex-col rounded-3xl bg-white/60 shadow-[0_8px_24px_rgba(0,0,0,0.06)]`}>
        {!active ? (
          <div className="grid flex-1 place-items-center p-8 text-center text-sm text-ink/40">
            Seleziona una conversazione
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-ink/10 px-4 py-3">
              <button type="button" onClick={() => setActiveEmail(null)} className="md:hidden text-ink/50">
                ←
              </button>
              <span className="font-display flex-1 truncate text-xl text-ink">{active.customer_name || active.email}</span>
              <span className="font-poster rounded-full bg-ink/10 px-2 py-0.5 text-xs uppercase text-ink/60">
                {active.lang}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
              <AnimatePresence initial={false}>
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.94, x: m.direction === "in" ? -12 : 12 }}
                  animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                    m.direction === "in" ? "self-start bg-cream text-ink" : "self-end bg-red text-cream"
                  }`}
                >
                  <p className="whitespace-pre-line break-words">{m.body_it}</p>
                  <span className={`mt-1 block text-[0.65rem] ${m.direction === "in" ? "text-ink/40" : "text-cream/70"}`}>
                    {fmt(m.created_at)}
                  </span>
                </motion.div>
              ))}
              </AnimatePresence>
              {messages.length === 0 && <p className="text-center text-sm text-ink/40">Nessun messaggio.</p>}
            </div>

            {err && <p className="px-4 text-xs text-red">{err}</p>}
            <div className="flex items-center gap-2 border-t border-ink/10 p-3">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={1}
                placeholder="Scrivi in italiano…"
                className="min-h-[44px] flex-1 resize-none rounded-2xl border-2 border-ink/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-red"
              />
              <button
                type="button"
                onClick={send}
                disabled={sending || !input.trim()}
                className="shrink-0 rounded-full bg-red px-5 py-2.5 font-poster text-sm uppercase tracking-wide text-cream disabled:opacity-40"
              >
                {sending ? "…" : "Invia"}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ---------------- Sotto-schede (riutilizzabile) ---------------- */

function SubTabs({
  value,
  onChange,
  items,
  idBase,
}: {
  value: string;
  onChange: (v: string) => void;
  items: { id: string; label: string; icon: string; badge?: number }[];
  idBase: string;
}) {
  return (
    <nav className="flex w-fit gap-1 rounded-full bg-white/50 p-1 shadow-[0_4px_16px_rgba(0,0,0,0.05)]">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          className={`font-poster relative rounded-full px-4 py-2 text-sm uppercase tracking-wide transition-colors ${
            value === it.id ? "text-cream" : "text-ink/60 hover:text-red"
          }`}
        >
          {value === it.id && (
            <motion.span
              layoutId={idBase}
              className="absolute inset-0 rounded-full bg-red"
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative">
            {it.icon} {it.label}
            {it.badge ? (
              <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-yellow px-1 text-xs font-bold text-ink">
                {it.badge}
              </span>
            ) : null}
          </span>
        </button>
      ))}
    </nav>
  );
}

/* ---------------- Messaggi (Chat clienti + Modulo contatti) ---------------- */

function InboxTab({ api, onUnread }: { api: Api; onUnread: (n: number) => void }) {
  const [sub, setSub] = useState<"chat" | "contatti">("chat");
  const [unread, setUnread] = useState(0);

  const handleUnread = useCallback(
    (n: number) => {
      setUnread(n);
      onUnread(n);
    },
    [onUnread]
  );

  return (
    <section className="grid gap-4">
      <SubTabs
        idBase="inbox-sub"
        value={sub}
        onChange={(v) => setSub(v as typeof sub)}
        items={[
          { id: "chat", label: "Chat clienti", icon: "💬", badge: unread },
          { id: "contatti", label: "Modulo contatti", icon: "✉️" },
        ]}
      />
      {/* oba montowane na stałe → realtime i licznik zawsze aktywne */}
      <div className={sub === "chat" ? "" : "hidden"}>
        <ChatTab api={api} onUnread={handleUnread} />
      </div>
      <div className={sub === "contatti" ? "" : "hidden"}>
        <MessagesTab api={api} />
      </div>
    </section>
  );
}

/* ---------------- Ospiti (clienti che hanno prenotato + lista nera) ---------------- */

type Guest = {
  key: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  orders: number;
  lastAt: string;
  firstAt: string;
  lang: string | null;
  blocked: boolean;
  spend: number;
  avg: number;
  cancelled: number;
  favorite: string | null;
  note: string;
};

/** € z przecinkiem — wspólny format dla karty klienta. */
const fmtEur = (v: number) => `€ ${v.toFixed(2).replace(".", ",")}`;
/** VIP = stały bywalec albo duże wydatki. */
const isVip = (g: Guest) => g.orders - g.cancelled >= 5 || g.spend >= 100;
type BlockedGuest = { id: number; email: string | null; phone: string | null; name: string | null; reason: string | null; created_at: string };

function GuestsTab({ api, preset }: { api: Api; preset?: Jump | null }) {
  const [sub, setSub] = useState<"all" | "blocked">("all");
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const [blocked, setBlocked] = useState<BlockedGuest[]>([]);
  const [query, setQuery] = useState("");
  // karta klienta: rozwinięty gość + edycja notatki + sortowanie
  const [expanded, setExpanded] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [sort, setSort] = useState<"recent" | "orders" | "spend">("recent");

  // skok z globalnej wyszukiwarki → ustaw filtr na wskazanego gościa
  useEffect(() => {
    if (!preset?.query) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setQuery(preset.query);
    setSub("all");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [preset?.n, preset?.query]);

  const toggleExpand = (g: Guest) => {
    setNoteSaved(false);
    setExpanded((cur) => {
      const next = cur === g.key ? null : g.key;
      if (next) setNoteDraft(g.note ?? "");
      return next;
    });
  };

  const saveNote = async (g: Guest) => {
    if (noteBusy) return;
    setNoteBusy(true);
    const { json } = await api("/api/admin/guests", {
      method: "POST",
      body: JSON.stringify({ action: "note", key: g.key, note: noteDraft.trim() }),
    });
    setNoteBusy(false);
    if (json.ok) {
      setNoteSaved(true);
      setGuests((cur) => (cur ?? []).map((x) => (x.key === g.key ? { ...x, note: noteDraft.trim() } : x)));
      setTimeout(() => setNoteSaved(false), 2000);
    }
  };
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    api("/api/admin/guests")
      .then(({ json }) => {
        if (json.ok) {
          setGuests((json.guests as Guest[]) ?? []);
          setBlocked((json.blocked as BlockedGuest[]) ?? []);
          setErr(null);
        } else {
          setGuests([]);
          setErr(String(json.error ?? "Errore"));
        }
      })
      .catch(() => setGuests([]));
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const block = async (g: Guest) => {
    setBusy(g.key);
    await api("/api/admin/guests", {
      method: "POST",
      body: JSON.stringify({ action: "block", email: g.email, phone: g.phone, name: g.name }),
    });
    await load();
    setBusy(null);
  };
  const unblock = async (b: BlockedGuest) => {
    setBusy(`b${b.id}`);
    await api("/api/admin/guests", { method: "POST", body: JSON.stringify({ action: "unblock", id: b.id }) });
    await load();
    setBusy(null);
  };

  const fmt = (iso: string) => new Date(iso).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const filtered = useMemo(() => {
    if (!guests) return [];
    const q = query.trim().toLowerCase();
    const base = q ? guests.filter((g) => [g.name, g.email, g.phone].join(" ").toLowerCase().includes(q)) : guests;
    const arr = [...base];
    if (sort === "orders") arr.sort((a, b) => b.orders - a.orders);
    else if (sort === "spend") arr.sort((a, b) => b.spend - a.spend);
    // "recent" = kolejność z API (po ostatniej wizycie)
    return arr;
  }, [guests, query, sort]);

  const initials = (g: { name: string | null; email: string | null }) => (g.name || g.email || "?").slice(0, 2).toUpperCase();

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-3xl text-red">Ospiti</h2>
        <button
          type="button"
          onClick={load}
          className="font-poster rounded-full border-2 border-ink/20 px-4 py-1.5 text-sm uppercase hover:border-red hover:text-red"
        >
          Aggiorna
        </button>
      </div>

      <SubTabs
        idBase="guests-sub"
        value={sub}
        onChange={(v) => setSub(v as typeof sub)}
        items={[
          { id: "all", label: "Tutti", icon: "👥" },
          { id: "blocked", label: "Bloccati", icon: "⛔", badge: blocked.length || undefined },
        ]}
      />

      {err && <p className="text-sm text-red">{err === "no-service-key" ? "Configura la chiave service_role ed esegui la migrazione 0010." : err}</p>}

      {/* ---- TUTTI ---- */}
      {sub === "all" && (
        <>
          <div className="flex items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 py-2 focus-within:border-red">
            <span className="text-ink/40">🔎</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca: nome, email, telefono…"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-ink/40 hover:text-red">
                ✕
              </button>
            )}
          </div>

          {/* sortowanie: ostatni / najwięcej zamówień / najwięcej wydali */}
          <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [touch-action:pan-x] [overscroll-behavior-x:contain]">
            {([
              ["recent", "🕒 Recenti"],
              ["orders", "🧾 Più ordini"],
              ["spend", "💶 Più spesa"],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSort(k)}
                className={`font-poster shrink-0 rounded-full border-2 px-3 py-1 text-xs uppercase tracking-wide transition-colors ${
                  sort === k ? "border-blue bg-blue-soft text-blue-deep" : "border-ink/15 text-ink/60 hover:border-blue/40"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {guests === null &&
            [0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-3xl bg-white/50" />)}
          {guests !== null && filtered.length === 0 && !err && <p className="text-sm text-ink/50">Nessun ospite.</p>}

          <AnimatePresence initial={false} mode="popLayout">
            {filtered.map((g, i) => (
              <motion.article
                key={g.key}
                layout
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 8) * 0.035 }}
                whileHover={{ y: -2, boxShadow: "0 14px 36px rgba(0,0,0,0.1)" }}
                className="rounded-3xl bg-white/60 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
              >
                {/* nagłówek karty — klik rozwija szczegóły klienta */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleExpand(g)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") toggleExpand(g);
                  }}
                  className="flex cursor-pointer items-center gap-3"
                >
                  <span className={`font-poster grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm text-cream ${isVip(g) ? "bg-yellow !text-ink ring-2 ring-yellow-deep" : "bg-red"}`}>
                    {initials(g)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate text-xl text-ink">
                      {g.name || g.email || g.phone}
                      {isVip(g) && <span className="ml-2 rounded-full bg-yellow px-2 py-0.5 text-xs uppercase text-ink">⭐ VIP</span>}
                      {g.blocked && <span className="ml-2 rounded-full bg-red/15 px-2 py-0.5 text-xs uppercase text-red">Bloccato</span>}
                      {g.note && <span title="ha una nota" className="ml-2 text-sm">📌</span>}
                    </p>
                    <p className="flex flex-wrap gap-x-3 truncate text-xs text-ink/60">
                      {g.email && <span>{g.email}</span>}
                      {g.phone && <a href={`tel:${g.phone}`} onClick={(e) => e.stopPropagation()} className="text-red">{g.phone}</a>}
                      <span>🧾 {g.orders} ord.</span>
                      <span className="text-blue-deep">💶 {fmtEur(g.spend)}</span>
                      <span>ultimo {fmt(g.lastAt)}</span>
                    </p>
                  </div>
                  <span aria-hidden="true" className={`text-ink/40 transition-transform ${expanded === g.key ? "rotate-180" : ""}`}>▾</span>
                  <button
                    type="button"
                    disabled={busy === g.key}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (g.blocked) unblock({ id: 0, email: g.email, phone: g.phone, name: g.name, reason: null, created_at: "" });
                      else block(g);
                    }}
                    className={`font-poster shrink-0 rounded-full border-2 px-3 py-1.5 text-xs uppercase transition-colors disabled:opacity-40 ${
                      g.blocked
                        ? "border-ink/20 text-ink/60 hover:border-ink hover:text-ink"
                        : "border-red/40 text-red hover:bg-red hover:text-cream"
                    }`}
                  >
                    {busy === g.key ? "…" : g.blocked ? "Sblocca" : "Blocca"}
                  </button>
                </div>

                {/* KARTA KLIENTA — statystyki + notatka */}
                <AnimatePresence initial={false}>
                  {expanded === g.key && (
                    <motion.div
                      key="guest-det"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-cream/70 p-3 text-xs text-ink/70 sm:grid-cols-3">
                        <span>💶 Totale speso: <b className="text-blue-deep">{fmtEur(g.spend)}</b></span>
                        <span>📊 Scontrino medio: <b className="text-ink">{fmtEur(g.avg)}</b></span>
                        <span>⭐ Preferita: <b className="text-ink">{g.favorite ?? "—"}</b></span>
                        <span>🕒 Prima visita: <b className="text-ink">{fmt(g.firstAt)}</b></span>
                        <span>🔁 Ultima visita: <b className="text-ink">{fmt(g.lastAt)}</b></span>
                        <span>❌ Annullati: <b className={g.cancelled > 0 ? "text-red" : "text-ink"}>{g.cancelled}</b></span>
                        <span>🌐 Lingua: <b className="uppercase text-ink">{g.lang ?? "—"}</b></span>
                        <span>🧾 Ordini: <b className="text-ink">{g.orders}</b></span>
                        {isVip(g) && <span>👑 Cliente <b className="text-yellow-deep">VIP</b></span>}
                      </div>

                      {/* notatka o kliencie (alergie, preferencje, stolik…) */}
                      <div className="mt-2">
                        <div className="flex items-start gap-2 rounded-2xl border-2 border-ink/15 bg-white px-3 py-2 focus-within:border-blue">
                          <span aria-hidden="true" className="mt-1 text-ink/40">📌</span>
                          <textarea
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            rows={2}
                            maxLength={1000}
                            placeholder="Nota sul cliente: allergie, preferenze, tavolo preferito…"
                            className="min-w-0 flex-1 resize-none bg-transparent text-sm outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => saveNote(g)}
                            disabled={noteBusy || noteDraft.trim() === (g.note ?? "")}
                            className="font-poster shrink-0 self-center rounded-full bg-blue px-4 py-1.5 text-xs uppercase tracking-wide text-cream disabled:opacity-40"
                          >
                            {noteBusy ? "…" : noteSaved ? "Salvata ✓" : "Salva"}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            ))}
          </AnimatePresence>
        </>
      )}

      {/* ---- BLOCCATI (lista nera) ---- */}
      {sub === "blocked" && (
        <>
          {blocked.length === 0 && <p className="text-sm text-ink/50">Nessun ospite bloccato.</p>}
          <AnimatePresence initial={false} mode="popLayout">
            {blocked.map((b, i) => (
              <motion.article
                key={b.id}
                layout
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 8) * 0.035 }}
                className="flex items-center gap-3 rounded-3xl bg-white/60 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red/15 text-lg">⛔</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-xl text-ink">{b.name || b.email || b.phone}</p>
                  <p className="flex flex-wrap gap-x-3 truncate text-xs text-ink/60">
                    {b.email && <span>{b.email}</span>}
                    {b.phone && <span>{b.phone}</span>}
                    <span>dal {fmt(b.created_at)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy === `b${b.id}`}
                  onClick={() => unblock(b)}
                  className="font-poster shrink-0 rounded-full border-2 border-ink/20 px-3 py-1.5 text-xs uppercase text-ink/60 hover:border-ink hover:text-ink disabled:opacity-40"
                >
                  {busy === `b${b.id}` ? "…" : "Sblocca"}
                </button>
              </motion.article>
            ))}
          </AnimatePresence>
        </>
      )}
    </section>
  );
}

/* ---------------- Menu (editor) ---------------- */

const EMPTY_FORM = {
  id: 0,
  category_id: "",
  name: "",
  ing: [] as string[],
  price: "",
  note: "",
  isPizza: false,
  sort: 0,
  /** null = alergeny automatyczne (ze składników); tablica = ręczne nadpisanie */
  allergens: null as number[] | null,
  photo: "",
  hidden: false,
};

/** Cena edytowalna wprost z listy: klik → input → Enter/blur zapisuje. */
function QuickPrice({ item, api, onSaved }: { item: DbItem; api: Api; onSaved: () => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);

  const start = (e: React.MouseEvent) => {
    e.stopPropagation(); // nie otwieraj modala pozycji
    setVal(item.price ?? "");
    setEditing(true);
  };

  const save = async () => {
    const price = val.trim();
    setEditing(false);
    if (price === (item.price ?? "")) return; // bez zmian
    setBusy(true);
    await api("/api/admin/menu", {
      method: "POST",
      body: JSON.stringify({ action: "patch_item", payload: { id: item.id, price: price || null } }),
    });
    setBusy(false);
    onSaved();
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={val}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setVal(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") setEditing(false);
        }}
        placeholder="15,00"
        className="font-display w-28 rounded-xl border-2 border-red bg-white px-2 py-1 text-right text-lg text-red outline-none"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={start}
      title="Clicca per modificare il prezzo"
      className="font-display w-full rounded-xl border-2 border-transparent px-2 py-1 text-right text-lg tabular-nums text-red transition-colors hover:border-red/40 hover:bg-red/5"
    >
      {busy ? "…" : item.price ? euroPrice(item.price) : "€ —"}
    </button>
  );
}

function CategoryTitle({ cat, api, onSaved }: { cat: DbCat; api: Api; onSaved: () => void }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(cat.title);
  if (!edit)
    return (
      <button type="button" onClick={() => { setV(cat.title); setEdit(true); }} title="Cambia il nome della categoria" className="font-display text-left text-2xl text-red">
        {cat.title} <span className="text-sm text-ink/40">✎</span>
      </button>
    );
  return (
    <form
      className="flex flex-1 gap-2 pr-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (v.trim()) await api("/api/admin/menu", { method: "POST", body: JSON.stringify({ action: "upsert_category", payload: { ...cat, title: v.trim() } }) });
        setEdit(false);
        onSaved();
      }}
    >
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} aria-label="Nome della categoria" className="min-w-0 flex-1 rounded-xl border-2 border-ink/15 bg-white px-3 py-1.5 outline-none focus:border-red" />
      <button type="submit" className="pill px-4 text-sm">Salva</button>
    </form>
  );
}

function MenuTab({ api, secret, preset }: { api: Api; secret: string; preset?: Jump | null }) {
  const [cats, setCats] = useState<DbCat[]>([]);
  const [items, setItems] = useState<DbItem[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<string>("");
  const [form, setForm] = useState<typeof EMPTY_FORM | null>(null);
  const [ingQuery, setIngQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  // boks z listą — scrolluje się tylko on, reszta panelu stoi w miejscu
  const listRef = useRef<HTMLDivElement>(null);

  // skok z globalnej wyszukiwarki → aktywuj i przewiń do kategorii pozycji
  useEffect(() => {
    const cat = preset?.cat;
    if (!cat || cats.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveCat(cat);
    const el = document.getElementById(`admin-cat-${cat}`);
    const box = listRef.current;
    if (el && box) box.scrollTo({ top: el.offsetTop - 8, behavior: "smooth" });
  }, [preset?.n, preset?.cat, cats.length]);

  const load = useCallback(() => {
    api("/api/admin/menu")
      .then(({ json }) => {
        if (json.ok) {
          const cs = json.categories as DbCat[];
          setCats(cs);
          setItems(json.items as DbItem[]);
          setErr(null);
          setActiveCat((cur) => cur || cs[0]?.id || "");
        } else setErr(String(json.error ?? "Errore"));
      })
      .catch(() => {});
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const catItems = useMemo(
    () => items.filter((i) => i.category_id === activeCat),
    [items, activeCat]
  );

  // podpowiedzi tokenów składników (etykieta = włoskie tłumaczenie)
  const ingOptions = useMemo(() => {
    const q = ingQuery.trim().toLowerCase();
    return Object.entries(ING)
      .filter(([token, tr]) => !q || token.includes(q) || tr.it.toLowerCase().includes(q))
      .slice(0, 8);
  }, [ingQuery]);

  const save = async () => {
    if (!form || !form.name.trim()) return;
    setSaving(true);
    const payload = {
      id: form.id || undefined,
      category_id: form.category_id || activeCat,
      name: form.name.trim(),
      ing: form.ing,
      price: form.price.trim(),
      note: form.note.trim(),
      slug: form.isPizza ? slugify(form.name) : null,
      sort: form.sort,
      allergens: form.allergens, // null = automatyczne ze składników
      photo_url: form.photo || null,
      hidden: form.hidden,
    };
    const { json } = await api("/api/admin/menu", {
      method: "POST",
      body: JSON.stringify({ action: "upsert_item", payload }),
    });
    setSaving(false);
    if (json.ok) {
      setForm(null);
      load();
    } else setErr(String(json.error ?? "Errore"));
  };

  const del = async (id: number) => {
    await api("/api/admin/menu", { method: "POST", body: JSON.stringify({ action: "delete_item", payload: { id } }) });
    setForm(null);
    load();
  };

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-3xl leading-none text-red">
          Menu
          <span className="font-poster ml-3 align-middle text-xs uppercase tracking-[0.2em] text-ink/40">
            {cats.length} categorie · {items.length} voci
          </span>
        </h2>
        {/* oba guziki tej samej wysokości (h-11), żeby rząd był wyrównany */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="font-poster inline-flex h-11 items-center rounded-full border-2 border-blue/40 px-5 text-sm uppercase tracking-wide text-blue transition-colors hover:bg-blue hover:text-cream"
          >
            📄 Importa PDF / Word
          </button>
          <button
            type="button"
            onClick={() => setForm({ ...EMPTY_FORM, category_id: activeCat, sort: (catItems.at(-1)?.sort ?? 0) + 10 })}
            className="pill h-11 px-5 text-sm"
          >
            + Nuova voce
          </button>
        </div>
      </div>
      {err && (
        <p className="text-sm text-red">
          {err === "no-service-key"
            ? "Per modificare il menu configura SUPABASE_SERVICE_ROLE_KEY ed esegui la migrazione 0002."
            : err}
        </p>
      )}

      {/* selettore categoria */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [touch-action:pan-x] [overscroll-behavior-x:contain]">
        {cats.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setActiveCat(c.id);
              // przewiń TYLKO wewnątrz boksu listy (strona zostaje w miejscu)
              const el = document.getElementById(`admin-cat-${c.id}`);
              const box = listRef.current;
              if (el && box) box.scrollTo({ top: el.offsetTop - 8, behavior: "smooth" });
            }}
            className={`font-poster inline-flex h-9 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm uppercase tracking-wide transition-colors ${
              activeCat === c.id ? "border-red bg-red text-cream" : "border-ink/15 text-ink/70 hover:border-red"
            }`}
          >
            {c.title}
            {/* licznik pozycji — od razu widać, gdzie jest pusto */}
            <span
              className={`rounded-full px-1.5 text-[0.65rem] leading-[1.3rem] ${
                activeCat === c.id ? "bg-cream/25 text-cream" : "bg-ink/8 text-ink/50"
              }`}
            >
              {items.filter((i) => i.category_id === c.id).length}
            </span>
          </button>
        ))}
      </div>

      {/* lista pozycji — WSZYSTKIE kategorie naraz, przewijane WEWNĄTRZ boksu
          (nagłówek, chipy kategorii i reszta panelu zostają w miejscu) */}
      <div
        ref={listRef}
        className="admin-scroll relative grid max-h-[62vh] gap-6 rounded-3xl border-2 border-ink/10 bg-white/40 p-3 md:max-h-[65vh] md:p-4"
      >
        {cats.map((c) => {
          const its = items.filter((i) => i.category_id === c.id);
          return (
            <div key={c.id} id={`admin-cat-${c.id}`} className="grid gap-2">
              <div className="sticky top-0 z-[1] -mx-1 flex items-center justify-between rounded-xl bg-white/95 px-1 pb-1.5 pt-1 backdrop-blur-sm">
                <CategoryTitle cat={c} api={api} onSaved={load} />
                <span className="font-poster text-xs uppercase tracking-wide text-ink/40">
                  {its.length}
                </span>
              </div>
              {its.map((it) => (
                <div
                  key={it.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setForm({
                      id: it.id,
                      category_id: it.category_id,
                      name: it.name,
                      ing: it.ing ?? [],
                      price: it.price ?? "",
                      note: it.note ?? "",
                      isPizza: Boolean(it.slug),
                      sort: it.sort,
                      allergens: it.allergens ?? null,
                      photo: it.photo_url ?? "",
                      hidden: Boolean(it.hidden),
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") (e.currentTarget as HTMLElement).click();
                  }}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white/60 px-4 py-3 text-left shadow-[0_4px_14px_rgba(0,0,0,0.05)] transition-transform hover:-translate-y-0.5"
                >
                  <span className="min-w-0 break-words">
                    <span className={`font-display block text-xl ${it.hidden ? "text-ink/40 line-through" : "text-ink"}`}>{it.name}</span>
                    {it.ing?.length ? (
                      <span className="block text-xs text-ink/50">
                        {it.ing.map((tk) => ING[tk]?.it ?? tk).join(", ")}
                      </span>
                    ) : null}
                    <span className="font-poster block text-[0.65rem] uppercase tracking-wide text-blue/70">
                      All. {formatAllergens(sortAllergens(it.allergens ?? computeAllergens({ name: it.name, ing: it.ing, categoryId: it.category_id }))) || "—"}
                      {it.allergens ? " (manuale)" : ""}
                    </span>
                  </span>
                  {/* prawa kolumna o stałych szerokościach → ceny i ołówki
                      układają się w równą pionową linię na całej liście */}
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="w-5 text-center" title={it.slug ? "pizza" : undefined}>
                      {it.slug ? "🍕" : ""}
                    </span>
                    <span className="flex w-28 justify-end">
                      <QuickPrice item={it} onSaved={load} api={api} />
                    </span>
                    <span aria-hidden="true" className="w-4 text-center text-ink/40">✎</span>
                  </span>
                </div>
              ))}
              {its.length === 0 && <p className="text-sm text-ink/50">Categoria vuota.</p>}
            </div>
          );
        })}
        {cats.length === 0 && !err && <p className="text-sm text-ink/50">Nessuna categoria.</p>}
      </div>

      {/* MODALE modifica */}
      <AnimatePresence>
        {form && (
          <>
            <motion.div
              key="bg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setForm(null)}
              className="fixed inset-0 z-40 bg-ink/50"
            />
            <motion.div
              key="modal"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              /* telefon: arkusz od dołu · desktop: okno wyśrodkowane w pionie */
              className="admin-scroll fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-[2rem] bg-cream p-5 shadow-[0_-12px_44px_rgba(0,0,0,0.3)] md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:max-h-[86vh] md:w-[40rem] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[2rem] md:p-7 md:shadow-[0_24px_70px_rgba(43,19,15,0.4)]"
            >
              <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink/20 md:hidden" />
              <h3 className="font-display mb-4 text-2xl text-red">
                {form.id ? "Modifica voce" : "Nuova voce"}
              </h3>

              <div className="grid gap-3">
                <label className="grid gap-1">
                  <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Nome</span>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Margherita"
                    className="h-12 rounded-2xl border-2 border-ink/15 bg-white px-4 outline-none focus:border-red"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1">
                    <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Prezzo (€)</span>
                    <input
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="15,00"
                      className="h-12 rounded-2xl border-2 border-ink/15 bg-white px-4 outline-none focus:border-red"
                    />
                    <span className="text-[0.7rem] leading-snug text-ink/45">
                      Due prezzi (calice / bottiglia): «5,00 / 30,00». Intervallo: «1,00 – 6,00».
                    </span>
                  </label>
                  <label className="grid gap-1">
                    <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Nota</span>
                    <input
                      value={form.note}
                      onChange={(e) => setForm({ ...form, note: e.target.value })}
                      placeholder="bott. 0,33 LT"
                      className="h-12 rounded-2xl border-2 border-ink/15 bg-white px-4 outline-none focus:border-red"
                    />
                    <span className="text-[0.7rem] leading-snug text-ink/45">
                      Es. «per due persone», «gr. 500», «bicchiere / bottiglia 0,75 lt».
                    </span>
                  </label>
                </div>

                <label className="grid gap-1">
                  <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">Categoria</span>
                  <select
                    value={form.category_id || activeCat}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="h-12 rounded-2xl border-2 border-ink/15 bg-white px-4 outline-none focus:border-red"
                  >
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isPizza}
                    onChange={(e) => setForm({ ...form, isPizza: e.target.checked })}
                    className="h-5 w-5 accent-red"
                  />
                  <span className="text-sm">È una pizza</span>
                </label>

                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.hidden} onChange={(e) => setForm({ ...form, hidden: e.target.checked })} className="h-5 w-5 accent-red" />
                  <span className="text-sm">Nascosto dal sito (per esempio finito per oggi)</span>
                </label>

                <div className="flex items-center gap-4">
                  {form.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.photo} alt="" className="h-20 w-28 rounded-2xl object-cover" />
                  ) : (
                    <span className="grid h-20 w-28 place-items-center rounded-2xl bg-ink/5 text-xs text-ink/50">senza foto</span>
                  )}
                  <div className="grid gap-1.5">
                    <label className="pill w-fit cursor-pointer px-4 py-2 text-sm">
                      {photoBusy ? "Carico…" : form.photo ? "Cambia foto" : "Aggiungi foto"}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setPhotoBusy(true);
                          try {
                            const url = await uploadPhoto(f, secret);
                            setForm((cur) => (cur ? { ...cur, photo: url } : cur));
                          } catch (x) {
                            setErr(`Foto non caricata: ${x instanceof Error ? x.message : "errore"}`);
                          }
                          setPhotoBusy(false);
                        }}
                      />
                    </label>
                    {form.photo && (
                      <button type="button" onClick={() => setForm({ ...form, photo: "" })} className="w-fit text-sm underline">
                        Togli la foto
                      </button>
                    )}
                  </div>
                </div>

                {/* INGREDIENTI — token → traduzione automatica in 6 lingue */}
                <div className="grid gap-1">
                  <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">
                    Ingredienti (tradotti automaticamente in 6 lingue)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {form.ing.map((tk) => (
                      <button
                        key={tk}
                        type="button"
                        onClick={() => setForm({ ...form, ing: form.ing.filter((x) => x !== tk) })}
                        title="rimuovi"
                        className="font-poster rounded-full bg-red px-3 py-1 text-xs uppercase text-cream"
                      >
                        {ING[tk]?.it ?? tk} ✕
                      </button>
                    ))}
                  </div>
                  <input
                    value={ingQuery}
                    onChange={(e) => setIngQuery(e.target.value)}
                    placeholder="Cerca ingrediente… (es. funghi)"
                    className="mt-1 rounded-2xl border-2 border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-red"
                  />
                  {ingQuery && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {ingOptions
                        .filter(([tk]) => !form.ing.includes(tk))
                        .map(([tk, tr]) => (
                          <button
                            key={tk}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, ing: [...form.ing, tk] });
                              setIngQuery("");
                            }}
                            className="font-poster rounded-full border-2 border-ink/15 px-3 py-1 text-xs uppercase text-ink/70 hover:border-red hover:text-red"
                          >
                            + {tr.it}
                          </button>
                        ))}
                      {ingOptions.length === 0 && (
                        <span className="text-xs text-ink/50">Nessun ingrediente trovato nel dizionario.</span>
                      )}
                    </div>
                  )}
                  {form.ing.length > 0 && (
                    <p className="mt-1 text-xs text-ink/45">
                      🌍 EN: {form.ing.map((tk) => ING[tk]?.en ?? tk).join(", ")}
                      <br />🇵🇱 PL: {form.ing.map((tk) => ING[tk]?.pl ?? tk).join(", ")}
                    </p>
                  )}
                </div>

                {/* ALLERGENI — automatici dai prodotti, con override manuale */}
                <div className="grid gap-1.5">
                  <span className="font-poster text-xs uppercase tracking-[0.2em] text-ink/50">
                    Allergeni (Reg. UE 1169/2011)
                  </span>
                  {(() => {
                    const auto = computeAllergens({
                      name: form.name,
                      ing: form.ing,
                      categoryId: form.category_id || activeCat,
                      categoryTitle: cats.find((c) => c.id === (form.category_id || activeCat))?.title,
                    });
                    const manual = form.allergens !== null;
                    const shown = manual ? form.allergens! : auto;
                    return (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {/* 1–14 = allergeni UE · ultimo (*) = prodotto surgelato all'origine */}
                          {[...Array.from({ length: 14 }, (_, i) => i + 1), FROZEN].map((n) => {
                            const on = shown.includes(n);
                            return (
                              <button
                                key={n}
                                type="button"
                                disabled={!manual}
                                title={ALLERGEN_NAMES[n].it}
                                onClick={() => {
                                  if (!manual) return;
                                  const next = on
                                    ? form.allergens!.filter((x) => x !== n)
                                    : [...form.allergens!, n];
                                  setForm({ ...form, allergens: sortAllergens(next) });
                                }}
                                className={`font-poster rounded-full border-2 px-2.5 py-1 text-xs transition-colors ${
                                  on
                                    ? "border-red bg-red text-cream"
                                    : "border-ink/15 text-ink/50"
                                } ${manual ? "" : "opacity-80"}`}
                              >
                                {allergenLabel(n)} {ALLERGEN_NAMES[n].it}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-2">
                          {manual ? (
                            <button
                              type="button"
                              onClick={() => setForm({ ...form, allergens: null })}
                              className="font-poster rounded-full border-2 border-ink/20 px-3 py-1 text-xs uppercase text-ink/70 hover:border-red hover:text-red"
                            >
                              ↺ Torna automatico
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setForm({ ...form, allergens: auto })}
                              className="font-poster rounded-full border-2 border-ink/20 px-3 py-1 text-xs uppercase text-ink/70 hover:border-red hover:text-red"
                            >
                              ✏️ Modifica manualmente
                            </button>
                          )}
                          <span className="text-xs text-ink/45">
                            {manual
                              ? "Selezione manuale (salvata nel database)."
                              : "Calcolati automaticamente da ingredienti e categoria."}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* stopka modala — wszystkie guziki tej samej wysokości (h-11) */}
              <div className="mt-6 flex items-center justify-between gap-2 border-t-2 border-ink/10 pt-4">
                {form.id ? (
                  <button
                    type="button"
                    onClick={() => del(form.id)}
                    className="font-poster inline-flex h-11 items-center rounded-full border-2 border-red/50 px-5 text-sm uppercase tracking-wide text-red transition-colors hover:bg-red hover:text-cream"
                  >
                    Elimina
                  </button>
                ) : <span />}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm(null)}
                    className="font-poster inline-flex h-11 items-center rounded-full border-2 border-ink/20 px-5 text-sm uppercase tracking-wide text-ink transition-colors hover:border-ink/40"
                  >
                    Annulla
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="pill h-11 px-6 text-sm disabled:opacity-60"
                  >
                    {saving ? "Salvo…" : "Salva"}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* IMPORT z PDF/Word */}
      <AnimatePresence>
        {importOpen && (
          <ImportModal
            api={api}
            cats={cats}
            existing={items}
            onClose={() => setImportOpen(false)}
            onDone={() => {
              setImportOpen(false);
              load();
            }}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

/* ---------------- Import menu da PDF / Word ---------------- */

/** Normalizacja do porównań (bez ogonków/interpunkcji, małe litery). */
const impNorm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Odwrotny słownik składników: włoska nazwa (znormalizowana) → token. */
const ING_REVERSE: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  for (const [token, tr] of Object.entries(ING)) {
    out[impNorm(tr.it)] = token;
    out[impNorm(token)] = token;
  }
  return out;
})();

type ParsedRow = {
  key: number;
  name: string;
  price: string; // "9,50" albo ""
  ingText: string; // surowy tekst składników z pliku
  ing: string[]; // tokeny (dopasowane) + surowe słowa (niedopasowane)
  note: string;
  section: string; // nagłówek sekcji z pliku
  category_id: string; // przypisana kategoria (edytowalna per sekcja)
  status: "new" | "update" | "same";
  include: boolean;
};

/** Cena na końcu linii: "… 9,50" / "… € 12,00". */
const PRICE_RE = /(?:€\s*)?(\d{1,3}[.,]\d{2})\s*$/;

/** Czy linia wygląda na NAGŁÓWEK sekcji (krótko, wersaliki, bez ceny). */
function looksLikeHeading(line: string): boolean {
  if (line.length < 3 || line.length > 48) return false;
  if (PRICE_RE.test(line)) return false;
  const letters = line.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letters.length < 3) return false;
  const upper = letters.replace(/[^A-ZÀ-Ý]/g, "");
  return upper.length / letters.length > 0.8;
}

/** Tekst składników → tokeny (dopasowane do słownika) + surowe niedopasowane. */
function ingTextToTokens(text: string): string[] {
  return text
    .split(/[,;·•]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ING_REVERSE[impNorm(p)] ?? p.toLowerCase());
}

/** Parsuje linie tekstu z PDF/Worda na pozycje menu pogrupowane sekcjami. */
function parseMenuLines(
  lines: string[]
): { section: string; name: string; price: string; ingText: string }[] {
  const out: { section: string; name: string; price: string; ingText: string }[] = [];
  let section = "";
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;

    const priceM = line.match(PRICE_RE);
    if (priceM) {
      // pozycja z ceną: nazwa [ (składniki) ] … cena
      let body = line.slice(0, priceM.index).trim();
      body = body.replace(/[.·…_\-\s]+$/g, ""); // kropki wiodące do ceny
      let ingText = "";
      const parM = body.match(/\(([^)]*)\)/);
      if (parM) {
        ingText = parM[1].trim();
        body = body.replace(parM[0], "").replace(/\s+/g, " ").trim();
      }
      if (!body) continue;
      out.push({ section, name: body, price: priceM[1].replace(".", ","), ingText });
      continue;
    }

    if (looksLikeHeading(line)) {
      section = line.replace(/[:.]+$/, "");
      continue;
    }

    // linia bez ceny i nie-nagłówek: składniki poprzedniej pozycji
    // (typowe w PDF: nazwa+cena w jednej linii, składniki pod spodem)
    const prev = out[out.length - 1];
    if (prev && !prev.ingText && /[a-zà-ÿ]/.test(line)) {
      prev.ingText = line.replace(/^\(|\)$/g, "").trim();
    }
  }
  return out;
}

/** Zgadnij kategorię docelową po nagłówku sekcji z pliku. */
function guessCategory(section: string, cats: DbCat[]): string {
  const s = impNorm(section);
  if (!s) return cats[0]?.id ?? "";
  // 1) dokładne/zawierające dopasowanie tytułu istniejącej kategorii
  for (const c of cats) {
    const t = impNorm(c.title);
    if (t === s || t.includes(s) || s.includes(t)) return c.id;
  }
  // 2) słowa-klucze → identyfikatory kategorii KARTY 2026 (src/lib/menuData.ts).
  //    Dla każdego wzorca podajemy kilku kandydatów; wybieramy pierwszego,
  //    który naprawdę istnieje w bazie (stare identyfikatory zostawione na
  //    końcu list, gdyby ktoś importował do starszej karty).
  const KEY: [RegExp, string[]][] = [
    // pizze — od najbardziej szczegółowych wzorców
    [/pizz.*class|class.*pizz/, ["pizze-classiche", "classiche"]],
    [/bianch/, ["pizze-bianche", "bianche"]],
    [/special|novita/, ["pizze-speciali", "speciali"]],
    [/calzon/, ["calzoni"]],
    [/focacc|panin/, ["focacce", "focacce-classic"]],
    // przystawki i smażone
    [/antipast.*mare|mare/, ["antipasti-mare"]],
    [/antipast/, ["antipasti-terra", "antipasti"]],
    [/sfizios|fritt.*sfizi|frittur/, ["sfiziosita-fritte", "fritti"]],
    // dania
    [/insalaton|insalat/, ["insalatone", "contorni"]],
    [/prim.*piatt|lasagn|past/, ["primi"]],
    [/carn.*fritt|cotolett/, ["carni-fritte"]],
    [/carn.*special|wagyu|picanha|costata/, ["carni-speciali"]],
    [/carn/, ["carni-classiche", "carni-speciali"]],
    [/contorn/, ["contorni"]],
    // dodatki do pizzy
    [/aggiunt|variazion/, ["aggiunte"]],
    [/sostituzion/, ["sostituzioni"]],
    // słodkie
    [/gelat|semifredd|tartufo/, ["gelati"]],
    [/dolc|dessert/, ["dessert", "dolci"]],
    // napoje — kolejność ma znaczenie: „vini rossi" przed samym „vini"
    [/aperitiv|spritz|crodino/, ["aperitivi"]],
    [/bollicin|prosecco|spumant/, ["bollicine", "vini-bianchi"]],
    [/vin.*bianch|bianch.*vin/, ["vini-bianchi"]],
    [/vin.*ross|ross.*vin/, ["vini-rossi"]],
    [/vin.*casa|casa.*vin/, ["vini-casa"]],
    [/vin/, ["vini-casa", "vini-rossi", "vini-bianchi", "vini"]],
    [/birr.*artigian|artigian.*birr/, ["birre-artigianali"]],
    [/birr/, ["birre", "birre-artigianali"]],
    [/bevand|bibit|drink|acqua|cola/, ["bevande", "bibite"]],
    [/caffetter|caffe|cappuccin/, ["caffetteria"]],
    [/amar|digestiv|grappa|liquor/, ["amari"]],
  ];
  for (const [re, ids] of KEY) {
    if (re.test(s)) {
      for (const id of ids) if (cats.some((c) => c.id === id)) return id;
    }
  }
  return cats[0]?.id ?? "";
}

function ImportModal({
  api,
  cats,
  existing,
  onClose,
  onDone,
}: {
  api: Api;
  cats: DbCat[];
  existing: DbItem[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"pick" | "preview" | "done">("pick");
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<{ inserted: number; updated: number; errors: string[] } | null>(null);

  // istniejące pozycje po (kategoria, znormalizowana nazwa) → wykrywanie duplikatów
  const existingMap = useMemo(() => {
    const m = new Map<string, DbItem>();
    for (const it of existing) m.set(`${it.category_id}::${impNorm(it.name)}`, it);
    return m;
  }, [existing]);

  /** Po sparsowaniu / zmianie kategorii: przelicz status (nowa/aktualizacja/bez zmian). */
  const withStatus = useCallback(
    (r: Omit<ParsedRow, "status" | "include">): ParsedRow => {
      const ex = existingMap.get(`${r.category_id}::${impNorm(r.name)}`);
      let status: ParsedRow["status"] = "new";
      if (ex) {
        const samePrice = (ex.price ?? "") === (r.price || "");
        const sameIng =
          r.ing.length === 0 || (ex.ing ?? []).join("|") === r.ing.join("|");
        status = samePrice && sameIng ? "same" : "update";
      }
      return { ...r, status, include: status !== "same" };
    },
    [existingMap]
  );

  const handleFile = async (file: File) => {
    setBusy(true);
    setErr(null);
    setFileName(file.name);
    try {
      let lines: string[] = [];
      if (/\.pdf$/i.test(file.name)) {
        // PDF → tekst per strona; linie sklejane po współrzędnej Y
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();
        const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p);
          const content = await page.getTextContent();
          const byY = new Map<number, { x: number; s: string }[]>();
          for (const item of content.items as { str?: string; transform?: number[] }[]) {
            if (!item.str?.trim() || !item.transform) continue;
            const y = Math.round(item.transform[5] / 4) * 4; // grupuj wiersze co ~4pt
            const list = byY.get(y) ?? [];
            list.push({ x: item.transform[4], s: item.str });
            byY.set(y, list);
          }
          const ys = Array.from(byY.keys()).sort((a, b) => b - a); // od góry strony
          for (const y of ys) {
            const parts = byY.get(y)!.sort((a, b) => a.x - b.x).map((i) => i.s);
            lines.push(parts.join(" "));
          }
        }
      } else if (/\.docx?$/i.test(file.name)) {
        // Word → czysty tekst (mammoth ma wbudowany build przeglądarkowy)
        const mammoth = await import("mammoth");
        const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        lines = res.value.split(/\r?\n/);
      } else {
        throw new Error("Formato non supportato — carica un .pdf o .docx");
      }

      const parsed = parseMenuLines(lines);
      if (parsed.length === 0) {
        throw new Error('Nessuna voce riconosciuta nel file (serve "nome + prezzo", es. "Margherita 6,00").');
      }
      setRows(
        parsed.map((p, i) =>
          withStatus({
            key: i,
            name: p.name,
            price: p.price,
            ingText: p.ingText,
            ing: p.ingText ? ingTextToTokens(p.ingText) : [],
            note: "",
            section: p.section || "(senza sezione)",
            category_id: guessCategory(p.section, cats),
          })
        )
      );
      setPhase("preview");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  /** Zmiana kategorii dla CAŁEJ sekcji z pliku. */
  const setSectionCat = (section: string, category_id: string) => {
    setRows((rs) => rs.map((r) => (r.section === section ? withStatus({ ...r, category_id }) : r)));
  };

  const doImport = async () => {
    const selected = rows.filter((r) => r.include);
    if (selected.length === 0) return;
    setBusy(true);
    const { json } = await api("/api/admin/menu", {
      method: "POST",
      body: JSON.stringify({
        action: "import_items",
        payload: {
          items: selected.map((r) => ({
            category_id: r.category_id,
            name: r.name,
            ing: r.ing,
            price: r.price || null,
          })),
        },
      }),
    });
    setBusy(false);
    if (json.ok) {
      setResult({
        inserted: Number(json.inserted ?? 0),
        updated: Number(json.updated ?? 0),
        errors: (json.errors as string[]) ?? [],
      });
      setPhase("done");
    } else {
      setErr(String(json.error ?? "Errore"));
    }
  };

  const sections = useMemo(() => {
    const out: { section: string; rows: ParsedRow[] }[] = [];
    for (const r of rows) {
      const last = out[out.length - 1];
      if (last && last.section === r.section) last.rows.push(r);
      else out.push({ section: r.section, rows: [r] });
    }
    return out;
  }, [rows]);

  const STATUS_UI: Record<ParsedRow["status"], { label: string; cls: string }> = {
    new: { label: "NUOVA", cls: "bg-green-700/15 text-green-800" },
    update: { label: "AGGIORNA", cls: "bg-yellow/30 text-ink" },
    same: { label: "UGUALE", cls: "bg-ink/10 text-ink/50" },
  };

  return (
    <>
      <motion.div
        key="imp-bg"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-ink/50"
      />
      <motion.div
        key="imp-modal"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90vh] flex-col rounded-t-[2rem] bg-cream p-5 shadow-[0_-12px_44px_rgba(0,0,0,0.3)] md:inset-x-auto md:left-1/2 md:w-[52rem] md:-translate-x-1/2"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-ink/20" />
        <h3 className="font-display mb-1 shrink-0 text-2xl text-red">📄 Importa menu da PDF / Word</h3>

        {phase === "pick" && (
          <div className="grid gap-3 py-4">
            <p className="text-sm text-ink/70">
              Carica la carta in <b>.pdf</b> o <b>.docx</b>: le voci vengono riconosciute
              (nome · ingredienti · prezzo), abbinate alle categorie e importate{" "}
              <b>senza creare duplicati</b> — le voci già presenti vengono solo aggiornate.
            </p>
            <label className="grid cursor-pointer place-items-center gap-2 rounded-3xl border-2 border-dashed border-ink/25 bg-white/50 px-6 py-10 text-center transition-colors hover:border-red">
              <span className="text-4xl" aria-hidden="true">📎</span>
              <span className="font-poster text-sm uppercase tracking-wide text-ink/70">
                {busy ? "Leggo il file…" : "Clicca e scegli il file (.pdf / .docx)"}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
                className="hidden"
              />
            </label>
            {err && <p className="text-sm text-red">{err}</p>}
          </div>
        )}

        {phase === "preview" && (
          <>
            <p className="shrink-0 pb-2 text-xs text-ink/55">
              <b>{fileName}</b> — {rows.length} voci riconosciute · seleziona cosa importare.
              Categoria modificabile per ogni sezione del file.
            </p>
            <div className="admin-scroll min-h-0 flex-1 overflow-y-auto rounded-2xl border-2 border-ink/10 bg-white/40 p-3">
              {sections.map((sec) => (
                <div key={sec.section} className="mb-4">
                  <div className="sticky top-0 z-[1] mb-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/95 px-1 py-1 backdrop-blur-sm">
                    <span className="font-poster text-xs uppercase tracking-[0.15em] text-ink/60">
                      📁 {sec.section}
                    </span>
                    <select
                      value={sec.rows[0]?.category_id ?? ""}
                      onChange={(e) => setSectionCat(sec.section, e.target.value)}
                      className="rounded-xl border-2 border-ink/15 bg-white px-2 py-1 text-xs outline-none focus:border-red"
                    >
                      {cats.map((c) => (
                        <option key={c.id} value={c.id}>→ {c.title}</option>
                      ))}
                    </select>
                  </div>
                  {sec.rows.map((r) => (
                    <label
                      key={r.key}
                      className={`mb-1 flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors ${
                        r.include ? "bg-white/70" : "bg-transparent opacity-60"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={r.include}
                        onChange={(e) =>
                          setRows((rs) =>
                            rs.map((x) => (x.key === r.key ? { ...x, include: e.target.checked } : x))
                          )
                        }
                        className="h-4 w-4 shrink-0 accent-red"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="font-display block truncate text-base leading-tight text-ink">{r.name}</span>
                        {r.ingText && <span className="block truncate text-xs text-ink/50">{r.ingText}</span>}
                      </span>
                      {r.price && <span className="font-display shrink-0 text-sm text-red">€ {r.price}</span>}
                      <span className={`font-poster shrink-0 rounded-full px-2 py-0.5 text-[0.6rem] tracking-wide ${STATUS_UI[r.status].cls}`}>
                        {STATUS_UI[r.status].label}
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
            {err && <p className="shrink-0 pt-2 text-sm text-red">{err}</p>}
            <div className="flex shrink-0 items-center justify-between gap-2 pt-3">
              <button
                type="button"
                onClick={() => {
                  setPhase("pick");
                  setRows([]);
                }}
                className="font-poster rounded-full border-2 border-ink/20 px-4 py-2 text-sm uppercase"
              >
                ← Altro file
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-ink/55">
                  {rows.filter((r) => r.include).length} da importare
                </span>
                <button
                  type="button"
                  onClick={doImport}
                  disabled={busy || rows.every((r) => !r.include)}
                  className="pill px-6 py-2 text-sm disabled:opacity-60"
                >
                  {busy ? "Importo…" : "Importa"}
                </button>
              </div>
            </div>
          </>
        )}

        {phase === "done" && result && (
          <div className="grid gap-3 py-6 text-center">
            <p className="text-5xl" aria-hidden="true">✅</p>
            <p className="font-display text-2xl text-ink">
              Aggiunte {result.inserted} · Aggiornate {result.updated}
            </p>
            {result.errors.length > 0 && (
              <p className="text-sm text-red">Errori: {result.errors.join(" · ")}</p>
            )}
            <button type="button" onClick={onDone} className="pill mx-auto px-8 py-2.5 text-sm">
              Chiudi
            </button>
          </div>
        )}
      </motion.div>
    </>
  );
}
