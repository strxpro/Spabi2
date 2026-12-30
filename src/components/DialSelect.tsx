"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import CountryFlag from "./CountryFlag";

/**
 * Wybór kierunkowego kraju: guzik z flagą + rozwijana lista (ok. 10 pozycji
 * widocznych, reszta w scrollu) z wyszukiwarką po nazwie i numerze.
 * Flagi emoji — bez dodatkowych zasobów. Zamyka się klikiem poza / Escape.
 */

export type DialCountry = { flag: string; name: string; dial: string; iso: string };

// najczęstsi goście Sardynii najpierw, potem reszta alfabetycznie
export const DIAL_COUNTRIES: DialCountry[] = [
  { flag: "🇮🇹", name: "Italia", dial: "+39", iso: "IT" },
  { flag: "🇵🇱", name: "Polska", dial: "+48", iso: "PL" },
  { flag: "🇬🇧", name: "United Kingdom", dial: "+44", iso: "GB" },
  { flag: "🇩🇪", name: "Deutschland", dial: "+49", iso: "DE" },
  { flag: "🇫🇷", name: "France", dial: "+33", iso: "FR" },
  { flag: "🇪🇸", name: "España", dial: "+34", iso: "ES" },
  { flag: "🇺🇸", name: "United States", dial: "+1", iso: "US" },
  { flag: "🇦🇹", name: "Österreich", dial: "+43", iso: "AT" },
  { flag: "🇧🇪", name: "België", dial: "+32", iso: "BE" },
  { flag: "🇧🇬", name: "България", dial: "+359", iso: "BG" },
  { flag: "🇭🇷", name: "Hrvatska", dial: "+385", iso: "HR" },
  { flag: "🇨🇿", name: "Česko", dial: "+420", iso: "CZ" },
  { flag: "🇩🇰", name: "Danmark", dial: "+45", iso: "DK" },
  { flag: "🇪🇪", name: "Eesti", dial: "+372", iso: "EE" },
  { flag: "🇫🇮", name: "Suomi", dial: "+358", iso: "FI" },
  { flag: "🇬🇷", name: "Ελλάδα", dial: "+30", iso: "GR" },
  { flag: "🇭🇺", name: "Magyarország", dial: "+36", iso: "HU" },
  { flag: "🇮🇪", name: "Ireland", dial: "+353", iso: "IE" },
  { flag: "🇮🇸", name: "Ísland", dial: "+354", iso: "IS" },
  { flag: "🇱🇹", name: "Lietuva", dial: "+370", iso: "LT" },
  { flag: "🇱🇺", name: "Luxembourg", dial: "+352", iso: "LU" },
  { flag: "🇱🇻", name: "Latvija", dial: "+371", iso: "LV" },
  { flag: "🇲🇹", name: "Malta", dial: "+356", iso: "MT" },
  { flag: "🇳🇱", name: "Nederland", dial: "+31", iso: "NL" },
  { flag: "🇳🇴", name: "Norge", dial: "+47", iso: "NO" },
  { flag: "🇵🇹", name: "Portugal", dial: "+351", iso: "PT" },
  { flag: "🇷🇴", name: "România", dial: "+40", iso: "RO" },
  { flag: "🇸🇪", name: "Sverige", dial: "+46", iso: "SE" },
  { flag: "🇸🇮", name: "Slovenija", dial: "+386", iso: "SI" },
  { flag: "🇸🇰", name: "Slovensko", dial: "+421", iso: "SK" },
  { flag: "🇨🇭", name: "Schweiz / Suisse", dial: "+41", iso: "CH" },
  { flag: "🇺🇦", name: "Україна", dial: "+380", iso: "UA" },
  { flag: "🇦🇺", name: "Australia", dial: "+61", iso: "AU" },
  { flag: "🇧🇷", name: "Brasil", dial: "+55", iso: "BR" },
  { flag: "🇨🇦", name: "Canada", dial: "+1", iso: "CA" },
  { flag: "🇯🇵", name: "日本", dial: "+81", iso: "JP" },
];

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function DialSelect({
  value,
  onChange,
  searchPlaceholder = "Search…",
  className = "field flex w-auto items-center gap-2",
}: {
  value: DialCountry;
  onChange: (c: DialCountry) => void;
  searchPlaceholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  // lista otwiera się w górę, gdy pod polem brakuje miejsca (nie ucieka za ekran)
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const r = rootRef.current?.getBoundingClientRect();
    if (r) setDropUp(window.innerHeight - r.bottom < 280 && r.top > 300);
    // focus na szukajce po otwarciu
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const query = norm(q.trim());
    if (!query) return DIAL_COUNTRIES;
    return DIAL_COUNTRIES.filter(
      (c) => norm(c.name).includes(query) || c.dial.includes(query) || norm(c.iso).includes(query)
    );
  }, [q]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!open) setQ(""); // świeża lista przy każdym otwarciu
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={className}
      >
        <CountryFlag iso={value.iso} className="h-4 w-[21px] shrink-0 rounded-[2px]" />
        <span className="tabular-nums">{value.dial}</span>
        <span aria-hidden="true" className={`text-ink/40 transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: dropUp ? -8 : 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: dropUp ? -6 : 6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-0 z-50 w-60 overflow-hidden rounded-2xl bg-white shadow-[0_18px_50px_rgba(43,19,15,0.25)] ring-1 ring-ink/10 ${
              dropUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
            }`}
          >
            <div className="flex items-center gap-2 border-b border-ink/10 px-3 py-2">
                            <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none"
              />
            </div>
            {/* ~6 pozycji widocznych, reszta w scrollu — lista nie ucieka za ekran */}
            <ul
              role="listbox"
              className="admin-scroll overflow-y-auto overscroll-contain py-1"
              style={{ maxHeight: "min(15rem, 38vh)" }}
            >
              {filtered.map((c) => {
                const active = c.iso === value.iso;
                return (
                  <li key={c.iso}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(c);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors ${
                        active ? "bg-blue-soft" : "hover:bg-cream-soft"
                      }`}
                    >
                      <CountryFlag iso={c.iso} className="h-4 w-[21px] shrink-0 rounded-[2px]" />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <span className="font-poster shrink-0 text-xs text-ink/50">{c.dial}</span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 && (
                <li className="px-3 py-4 text-center text-sm text-ink/40">—</li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
