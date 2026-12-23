"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";

/**
 * SUPER PANEL (/strx) — kokpit dewelopera, PO POLSKU (admin klienta jest po
 * włosku). Feature-flagi strony w jednym miejscu: każdy przełącznik zapisuje
 * site_settings przez /api/admin/settings i strona reaguje bez deployu.
 *
 * Nowa flaga = 1 wpis w FLAGS niżej + klucz w ALLOWED_KEYS w
 * src/app/api/admin/settings/route.ts + odczyt na stronie.
 */

const SECRET_KEY = "spabi-dev-secret";

type FlagDef = {
  key: string;
  icon: string;
  name: string;
  onText: string;
  offText: string;
  /** true = włączone jest stanem „bezpiecznym" (zielone gdy ON) */
  onIsGood: boolean;
};

const FLAGS: FlagDef[] = [
  {
    key: "ordering_enabled",
    icon: "🛵",
    name: "Zamów i odbierz (Ordina & Ritira)",
    onText: "WŁĄCZONE — klienci mogą zamawiać ze strony (przyciski, koszyk, formularz)",
    offText: "WYŁĄCZONE — wszystkie przyciski zamawiania i formularz są ukryte",
    onIsGood: true,
  },
  {
    key: "construction_gate",
    icon: "🚧",
    name: "Bramka „strona w budowie”",
    onText: "AKTYWNA — strona schowana za hasłem (to samo co do panelu)",
    offText: "WYŁĄCZONA — strona publiczna dla wszystkich",
    onIsGood: false,
  },
  {
    key: "gallery_enabled",
    icon: "🖼️",
    name: "Galeria zdjęć na stronie głównej",
    onText: "WIDOCZNA — karuzela ze zdjęciami pod nagłówkiem „Mozzarella filante”",
    offText: "UKRYTA — sekcja jest w kodzie, tylko się nie pokazuje",
    onIsGood: true,
  },
  {
    key: "reservations_enabled",
    icon: "🪑",
    name: "Rezerwacja stolika (formularz kontaktowy)",
    onText: "WŁĄCZONA — zakładka „Zarezerwuj stolik” jest widoczna",
    offText: "WYŁĄCZONA — zostaje tylko zwykła wiadomość",
    onIsGood: true,
  },
  {
    key: "reports_enabled",
    icon: "📊",
    name: "Wieczorny raport na Telegramie",
    onText: "WŁĄCZONY — bot wysyła podsumowanie dnia ok. 22:45–23:45",
    offText: "WYŁĄCZONY — raport tylko na żądanie (/oggi)",
    onIsGood: true,
  },
  {
    key: "notifications_enabled",
    icon: "🔔",
    name: "Powiadomienia bota (nowe opinie)",
    onText: "WŁĄCZONE — bot pisze na Telegramie o nowych opiniach",
    offText: "WYŁĄCZONE — bot milczy (zamówienia z Make działają dalej)",
    onIsGood: true,
  },
];

/** Klucz w site_settings z listą adresów zdjęć karuzeli. */
const GALLERY_KEY = "gallery_photos";

type Status = {
  live: boolean | null;
  categories: number | null;
  items: number | null;
};

export default function DevPanel() {
  const [secret, setSecret] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const [flags, setFlags] = useState<Record<string, boolean | null>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // GALERIA — lista adresów zdjęć (jeden na linię) edytowana z tego panelu
  const [gallery, setGallery] = useState("");
  const [gallerySaved, setGallerySaved] = useState(false);
  // bez skonfigurowanego Supabase od razu wiadomo: menu statyczne
  const [status, setStatus] = useState<Status>(() =>
    supabase ? { live: null, categories: null, items: null } : { live: false, categories: null, items: null }
  );

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(path, {
        ...init,
        headers: {
          "content-type": "application/json",
          "x-admin-secret": secret ?? "",
          ...(init?.headers ?? {}),
        },
      });
      return { status: res.status, json: (await res.json()) as Record<string, unknown> };
    },
    [secret]
  );

  // sesja zapamiętana w przeglądarce
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(SECRET_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (s) setSecret(s);
    } catch {
      /* ignoruj */
    }
  }, []);

  const loadFlags = useCallback(async () => {
    const { status: st, json } = await api("/api/admin/settings");
    if (st === 401) {
      setSecret(null);
      try {
        sessionStorage.removeItem(SECRET_KEY);
      } catch {
        /* ignoruj */
      }
      return;
    }
    if (json.ok) {
      const s = (json.settings ?? {}) as Record<string, unknown>;
      const next: Record<string, boolean | null> = {};
      for (const f of FLAGS) next[f.key] = f.key in s ? s[f.key] === true : null;
      setFlags(next);
      const photos = s[GALLERY_KEY];
      setGallery(Array.isArray(photos) ? photos.filter((p) => typeof p === "string").join("\n") : "");
      setErr(null);
    } else if (json.error === "no-service-key") {
      setErr("Brak SUPABASE_SERVICE_ROLE_KEY na serwerze (Vercel).");
    } else {
      setErr("Uruchom migracje 0013 + 0014 w Supabase (SQL Editor).");
    }
  }, [api]);

  // stan menu (przez publiczny klucz anon — to samo widzi strona)
  useEffect(() => {
    if (!secret) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFlags();
    if (!supabase) return; // status ustawiony już przy inicjalizacji
    Promise.all([
      supabase.from("menu_categories").select("id", { count: "exact", head: true }),
      supabase.from("menu_items").select("id", { count: "exact", head: true }),
    ]).then(([c, i]) => {
      setStatus({
        live: !c.error && (c.count ?? 0) > 0,
        categories: c.count ?? null,
        items: i.count ?? null,
      });
    });
  }, [secret, loadFlags]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = input.trim();
    if (!candidate) return;
    setChecking(true);
    setLoginErr(null);
    const res = await fetch("/api/admin/settings", {
      headers: { "x-admin-secret": candidate },
    });
    setChecking(false);
    if (res.status === 401) {
      setLoginErr("Błędne hasło.");
      return;
    }
    try {
      sessionStorage.setItem(SECRET_KEY, candidate);
    } catch {
      /* ignoruj */
    }
    setSecret(candidate);
    setInput("");
  };

  const toggle = async (key: string) => {
    const cur = flags[key];
    if (cur === null || cur === undefined || busyKey) return;
    const next = !cur;
    setBusyKey(key);
    setFlags((f) => ({ ...f, [key]: next })); // optymistycznie
    const { json } = await api("/api/admin/settings", {
      method: "POST",
      body: JSON.stringify({ key, value: next }),
    });
    setBusyKey(null);
    if (!json.ok) {
      setFlags((f) => ({ ...f, [key]: cur })); // cofnij
      setErr(String(json.error ?? "Błąd zapisu"));
    }
  };

  /** Zapisuje listę zdjęć galerii (jeden adres na linię). */
  const saveGallery = async () => {
    setBusyKey(GALLERY_KEY);
    setGallerySaved(false);
    const urls = gallery
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const { json } = await api("/api/admin/settings", {
      method: "POST",
      body: JSON.stringify({ key: GALLERY_KEY, value: urls }),
    });
    setBusyKey(null);
    if (json.ok) {
      setGallerySaved(true);
      window.setTimeout(() => setGallerySaved(false), 2500);
    } else {
      setErr(String(json.error ?? "Błąd zapisu galerii"));
    }
  };

  /* ---------- logowanie ---------- */
  if (!secret) {
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-6">
        <form onSubmit={login} className="w-full max-w-xs text-center">
          <p className="font-display text-4xl text-cream">
            str<span className="text-red">X</span>
          </p>
          <p className="font-poster mt-1 text-xs uppercase tracking-[0.3em] text-cream/40">
            super panel
          </p>
          <input
            type="password"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setLoginErr(null);
            }}
            placeholder="Hasło dewelopera"
            autoFocus
            className="mt-6 w-full rounded-full border-2 border-cream/20 bg-cream/10 px-5 py-3 text-center text-cream outline-none placeholder:text-cream/40 focus:border-red"
          />
          {loginErr && (
            <p className="font-poster mt-2 text-xs uppercase tracking-wide text-red">{loginErr}</p>
          )}
          <button
            type="submit"
            disabled={checking}
            className="font-poster mt-4 w-full rounded-full bg-red px-6 py-3 text-sm uppercase tracking-widest text-cream transition-transform hover:scale-[1.02] active:scale-95 disabled:opacity-50"
          >
            {checking ? "Sprawdzam…" : "Wejdź"}
          </button>
        </form>
      </main>
    );
  }

  /* ---------- panel ---------- */
  return (
    <main className="min-h-screen bg-ink px-4 py-10 md:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h1 className="font-display text-4xl text-cream">
              str<span className="text-red">X</span> · Super Panel
            </h1>
            <p className="font-poster mt-1 text-xs uppercase tracking-[0.25em] text-cream/40">
              tylko dla dewelopera · flagi działają bez deployu
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.removeItem(SECRET_KEY);
              } catch {
                /* ignoruj */
              }
              setSecret(null);
            }}
            className="font-poster rounded-full border border-cream/20 px-4 py-1.5 text-xs uppercase tracking-wide text-cream/60 hover:border-red hover:text-red"
          >
            Wyloguj
          </button>
        </div>

        {err && (
          <p className="mb-4 rounded-2xl border border-red/40 bg-red/10 px-4 py-3 text-sm text-red">
            ⚠️ {err}
          </p>
        )}

        {/* FLAGI — jeden guzik = zmiana na stronie */}
        <div className="grid gap-3">
          {FLAGS.map((f, idx) => {
            const val = flags[f.key];
            const good = val === null || val === undefined ? null : val === f.onIsGood;
            return (
              <motion.div
                key={f.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center justify-between gap-4 rounded-3xl border border-cream/10 bg-cream/5 p-5"
              >
                <div className="min-w-0">
                  <p className="font-display text-xl leading-tight text-cream">
                    {f.icon} {f.name}
                  </p>
                  <p
                    className={`font-poster mt-1 text-[0.65rem] uppercase tracking-[0.15em] ${
                      val === null || val === undefined
                        ? "text-cream/35"
                        : good
                          ? "text-green-400/90"
                          : "text-yellow"
                    }`}
                  >
                    {val === null || val === undefined
                      ? "brak wpisu w bazie — uruchom migracje 0013/0014"
                      : val
                        ? f.onText
                        : f.offText}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={val === true}
                  disabled={val === null || val === undefined || busyKey === f.key}
                  onClick={() => toggle(f.key)}
                  className={`relative h-10 w-20 shrink-0 rounded-full border-2 transition-colors disabled:opacity-40 ${
                    val ? "border-red bg-red" : "border-cream/25 bg-cream/10"
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    className={`absolute top-1 grid h-7 w-7 place-items-center rounded-full bg-cream text-xs text-ink shadow ${
                      val ? "right-1" : "left-1"
                    }`}
                  >
                    {busyKey === f.key ? "…" : val ? "✓" : "✕"}
                  </motion.span>
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* GALERIA — adresy zdjęć karuzeli, jeden na linię */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 rounded-3xl border border-cream/10 bg-cream/5 p-5"
        >
          <p className="font-display text-xl leading-tight text-cream">🖼️ Zdjęcia galerii</p>
          <p className="font-poster mt-1 text-[0.65rem] uppercase tracking-[0.15em] text-cream/40">
            jeden adres na linię · ścieżka z /public (np. /pizza/karuzela-1.jpg) albo link https
          </p>
          <textarea
            value={gallery}
            onChange={(e) => setGallery(e.target.value)}
            rows={6}
            spellCheck={false}
            placeholder={"/pizza/karuzela-1.jpg\n/pizza/karuzela-2.jpg\nhttps://…/zdjecie.jpg"}
            className="admin-scroll mt-3 w-full rounded-2xl border-2 border-cream/15 bg-ink/60 px-4 py-3 font-mono text-xs leading-relaxed text-cream outline-none placeholder:text-cream/25 focus:border-red"
          />
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={saveGallery}
              disabled={busyKey === GALLERY_KEY}
              className="font-poster rounded-full bg-red px-5 py-2 text-xs uppercase tracking-widest text-cream transition-transform hover:scale-[1.02] active:scale-95 disabled:opacity-50"
            >
              {busyKey === GALLERY_KEY ? "Zapisuję…" : "Zapisz zdjęcia"}
            </button>
            {gallerySaved && (
              <span className="font-poster text-xs uppercase tracking-wide text-green-400/90">
                zapisano ✓
              </span>
            )}
            <span className="font-poster text-[0.6rem] uppercase tracking-[0.15em] text-cream/30">
              pusta lista = zestaw domyślny
            </span>
          </div>
        </motion.div>

        {/* STATUS */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 grid grid-cols-3 gap-3"
        >
          {[
            {
              v: status.live === null ? "—" : status.live ? "BAZA" : "STATYCZNE",
              l: "źródło menu",
            },
            { v: status.categories ?? "—", l: "kategorii" },
            { v: status.items ?? "—", l: "pozycji" },
          ].map((c) => (
            <div key={c.l} className="rounded-2xl border border-cream/10 bg-cream/5 p-4 text-center">
              <p className="font-display text-2xl text-cream">{c.v}</p>
              <p className="font-poster mt-0.5 text-[0.6rem] uppercase tracking-[0.2em] text-cream/40">
                {c.l}
              </p>
            </div>
          ))}
        </motion.div>

        {/* SZYBKIE LINKI */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 flex flex-wrap gap-2"
        >
          {[
            { href: "/admin", label: "🇮🇹 Panel klienta (/admin)" },
            { href: "/", label: "🍕 Strona" },
            { href: "https://github.com/strxpro/SpabiNext", label: "GitHub" },
            { href: "https://vercel.com/dashboard", label: "Vercel" },
            { href: "https://supabase.com/dashboard", label: "Supabase" },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              target={l.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="font-poster rounded-full border border-cream/15 px-4 py-2 text-xs uppercase tracking-wide text-cream/70 transition-colors hover:border-red hover:text-red"
            >
              {l.label}
            </a>
          ))}
        </motion.div>

        <p className="font-poster mt-8 text-[0.6rem] uppercase tracking-[0.2em] text-cream/25">
          hasło: DEV_PANEL_SECRET (Vercel) · gdy brak — działa hasło admina
        </p>
      </div>
    </main>
  );
}
