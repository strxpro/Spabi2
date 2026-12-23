"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { smoothScrollTo } from "@/lib/smoothScroll";
import SeqLoader from "./SeqLoader";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/i18n/I18nProvider";
import { useReservation } from "@/lib/ReservationProvider";
import { supabase } from "@/lib/supabase";
import { renderEmail, renderOwnerEmail } from "@/lib/emailTemplate";
import { availableSlots, estimatePrep, isOpenNow, romeParts, type Slot } from "@/lib/openingHours";
import type { MenuItem } from "@/lib/menuData";
import { useMenu, useT } from "@/lib/MenuProvider";
import { ING, ingredientsText } from "@/lib/ingredients";
import { euroPrice, localPrice } from "@/lib/currency";
import { LOCALES } from "@/i18n/config";
import { catTitle, catKicker } from "@/lib/menuCategories";
import { itemName, itemNameAll } from "@/lib/menuItems";

// emoji dla kategorii — mikro-akcent wizualny w pop-oucie
const CAT_EMOJI: Record<string, string> = {
  // karta 2026
  "antipasti-terra": "🫒",
  "antipasti-mare": "🦑",
  "sfiziosita-fritte": "🍟",
  "pizze-speciali": "⭐",
  "pizze-bianche": "🧀",
  calzoni: "🥟",
  "pizze-classiche": "🍕",
  aggiunte: "➕",
  sostituzioni: "🔄",
  focacce: "🥪",
  insalatone: "🥬",
  primi: "🍝",
  "carni-fritte": "🍗",
  "carni-classiche": "🥩",
  "carni-speciali": "🥩",
  contorni: "🥗",
  aperitivi: "🍹",
  bevande: "🥤",
  birre: "🍺",
  "birre-artigianali": "🍻",
  vini: "🍷",
  "vini-casa": "🍷",
  bollicine: "🥂",
  "vini-bianchi": "🥂",
  "vini-rossi": "🍷",
  dessert: "🍰",
  gelati: "🍨",
  caffetteria: "☕",
  amari: "🥃",
  // identyfikatory ze starszej karty
  classiche: "🍕",
  bianche: "🧀",
  speciali: "⭐",
  hamburger: "🍔",
  panini: "🥪",
  fritti: "🍟",
  bibite: "🥤",
  dolci: "🍰",
  antipasti: "🫒",
  kebab: "🌯",
  piadine: "🌯",
};
const catEmoji = (id: string) => CAT_EMOJI[id] ?? "🍽️";

/** Losowy 5-cyfrowy numer zamówienia, np. "48213" (odsyłasz na WhatsApp: "48213 pronto"). */
function makeCode() {
  return String(Math.floor(10000 + Math.random() * 90000));
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// domyślny kierunkowy wg języka strony (klient może go edytować)
const DIAL: Record<string, string> = { it: "39", pl: "48", en: "44", es: "34", fr: "33", de: "49" };

// zostaw tylko cyfry i wiodący „+"; dodaj „+" jeśli klient go zapomni
function normalizePhone(v: string): string {
  let s = v.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  if (s && !s.startsWith("+")) s = "+" + s;
  return s;
}

// napisy weryfikacji e-mail (6 języków)
const VER: Record<string, { sendCode: string; codePh: string; verify: string; sent: string; ok: string; wrong: string; verifyFirst: string; resend: string }> = {
  it: { sendCode: "Invia codice", codePh: "Codice a 5 cifre", verify: "Verifica", sent: "Codice inviato!", ok: "Email verificata ✓", wrong: "Codice errato o scaduto", verifyFirst: "Verifica l'email per inviare l'ordine", resend: "Non ricevuto? Invia di nuovo" },
  pl: { sendCode: "Wyślij kod", codePh: "5-cyfrowy kod", verify: "Weryfikuj", sent: "Kod wysłany!", ok: "Email zweryfikowany ✓", wrong: "Błędny lub wygasły kod", verifyFirst: "Zweryfikuj e-mail, aby wysłać zamówienie", resend: "Nie dotarł? Wyślij ponownie" },
  en: { sendCode: "Send code", codePh: "5-digit code", verify: "Verify", sent: "Code sent!", ok: "Email verified ✓", wrong: "Wrong or expired code", verifyFirst: "Verify your email to send the order", resend: "Not received? Send again" },
  es: { sendCode: "Enviar código", codePh: "Código de 5 dígitos", verify: "Verificar", sent: "¡Código enviado!", ok: "Email verificado ✓", wrong: "Código incorrecto o caducado", verifyFirst: "Verifica el email para enviar el pedido", resend: "¿No llegó? Enviar de nuevo" },
  fr: { sendCode: "Envoyer le code", codePh: "Code à 5 chiffres", verify: "Vérifier", sent: "Code envoyé !", ok: "E-mail vérifié ✓", wrong: "Code incorrect ou expiré", verifyFirst: "Vérifiez l'e-mail pour envoyer la commande", resend: "Pas reçu ? Renvoyer" },
  de: { sendCode: "Code senden", codePh: "5-stelliger Code", verify: "Prüfen", sent: "Code gesendet!", ok: "E-Mail bestätigt ✓", wrong: "Falscher oder abgelaufener Code", verifyFirst: "E-Mail bestätigen, um die Bestellung zu senden", resend: "Nicht erhalten? Erneut senden" },
};

// toast powracającego / zablokowanego gościa (6 języków)
const GT: Record<string, { welcome: string; back: string; blockedTitle: string; blockedText: string; contact: string }> = {
  it: { welcome: "Bentornato", back: "che bello rivederti! Buon appetito 🍕", blockedTitle: "Ci dispiace", blockedText: "C'è un problema con questo account. Se pensi sia un errore, contattaci:", contact: "Contattaci" },
  pl: { welcome: "Miło Cię znów widzieć", back: "smacznego! 🍕", blockedTitle: "Przykro nam", blockedText: "Wystąpił problem z tym kontem. Jeśli uważasz, że to błąd, skontaktuj się z nami:", contact: "Kontakt" },
  en: { welcome: "Welcome back", back: "great to see you again! Enjoy 🍕", blockedTitle: "We're sorry", blockedText: "There's a problem with this account. If you think it's a mistake, contact us:", contact: "Contact us" },
  es: { welcome: "Bienvenido de nuevo", back: "¡qué bueno verte! Buen provecho 🍕", blockedTitle: "Lo sentimos", blockedText: "Hay un problema con esta cuenta. Si crees que es un error, contáctanos:", contact: "Contáctanos" },
  fr: { welcome: "Content de vous revoir", back: "bon appétit ! 🍕", blockedTitle: "Désolé", blockedText: "Un problème avec ce compte. Si vous pensez que c'est une erreur, contactez-nous :", contact: "Contact" },
  de: { welcome: "Willkommen zurück", back: "schön, dich wiederzusehen! 🍕", blockedTitle: "Es tut uns leid", blockedText: "Es gibt ein Problem mit diesem Konto. Wenn du denkst, das ist ein Fehler, kontaktiere uns:", contact: "Kontakt" },
};

// zgoda na regulamin (6 języków)
const TERMS_TXT: Record<string, { pre: string; link: string }> = {
  it: { pre: "Ho letto e accetto il", link: "Regolamento" },
  pl: { pre: "Przeczytałem i akceptuję", link: "Regulamin" },
  en: { pre: "I have read and accept the", link: "Terms" },
  es: { pre: "He leído y acepto los", link: "Términos" },
  fr: { pre: "J'ai lu et j'accepte les", link: "Conditions" },
  de: { pre: "Ich akzeptiere die", link: "AGB" },
};

/** Trzy „przeskakujące" kropki na guziku — lekki, natychmiastowy feedback. */
function LoadingDots() {
  return (
    <span className="inline-flex items-center justify-center gap-1.5 align-middle leading-none">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="inline-block h-2.5 w-2.5 rounded-full bg-cream"
          animate={{ y: [0, -7, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 }}
        />
      ))}
    </span>
  );
}

/** Nakładka ładowania WEWNĄTRZ karty formularza: formularz przygasa i rozmywa
 *  się, a na środku jeździ skuterek (przezroczysty WebP). Trwa tyle, ile wysyłka. */
function LoadingOverlay({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          // nakładka TYLKO na karcie formularza: tło przygasa i się rozmywa,
          // a skuterek jedzie na jej środku (strona zostaje widoczna)
          className="absolute inset-0 z-40 grid place-items-center rounded-[2rem] bg-ink/25 backdrop-blur-[6px]"
          aria-live="polite"
          aria-busy="true"
        >
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 24 }}
            className="sticky top-[38vh] rounded-[1.75rem] bg-cream-soft/95 p-3 shadow-[0_18px_50px_rgba(43,19,15,0.35)]"
          >
            <SeqLoader size={170} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Konfetti wystrzeliwane z lewej i prawej strony, opada płynnie. */
function Confetti() {
  const pieces = useMemo(() => {
    const colors = ["#d1201a", "#f4c420", "#3f8a46", "#e3701c", "#ffffff", "#e76f9e"];
    return Array.from({ length: 60 }).map((_, i) => {
      const left = i % 2 === 0;
      const r = (n: number) => Math.random() * n;
      return {
        id: i,
        left,
        color: colors[i % colors.length],
        top: 45 + r(20), // pion. punkt startu (środek-dół)
        dx: (left ? 1 : -1) * (120 + r(520)), // w bok, do środka
        up: 120 + r(240), // najpierw w górę
        down: 400 + r(360), // potem opada
        rot: (left ? 1 : -1) * (240 + r(720)),
        dur: 1.9 + r(1.4),
        w: 6 + r(6),
        h: 9 + r(8),
        round: r(1) > 0.6,
      };
    });
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[65] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute"
          style={{
            left: p.left ? "-2%" : "102%",
            top: `${p.top}%`,
            width: p.w,
            height: p.h,
            backgroundColor: p.color,
            borderRadius: p.round ? "9999px" : "2px",
          }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.dx, y: [0, -p.up, p.down], opacity: [1, 1, 0], rotate: p.rot }}
          transition={{ duration: p.dur, ease: [0.15, 0.75, 0.35, 1], times: [0, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

/** Pop-out z kategoriami + wyszukiwarką — dodawanie pozycji wprost z listy. */
function MenuPopout({
  open,
  onClose,
  searchPh,
  noResults,
}: {
  open: boolean;
  onClose: () => void;
  searchPh: string;
  noResults: string;
}) {
  const { add, inc, dec, qtyOf } = useReservation();
  const { locale } = useI18n();
  const { menu: MENU } = useMenu(); // żywe menu z bazy (spójne ze stroną i adminem)
  const [q, setQ] = useState("");
  const [activeCat, setActiveCat] = useState<string | null>(null);

  // blokada scrolla tła gdy otwarte
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const ql = q.trim().toLowerCase();
  // tekst do wyszukiwania: nazwa + składniki we WSZYSTKICH 6 językach (+ token)
  // → wpisujesz w dowolnym języku, znajdzie i pokaże w języku strony.
  const searchText = (it: MenuItem) => {
    const ingAll = (it.ing ?? []).flatMap((tk) => {
      const rec = (ING as Record<string, Record<string, string>>)[tk];
      return rec ? [tk, ...LOCALES.map((l) => rec[l] ?? "")] : [tk];
    });
    return [...itemNameAll(it.name), ...ingAll].join(" ").toLowerCase();
  };
  const searchResults = ql
    ? MENU.flatMap((c) => c.items.map((it) => ({ it, catId: c.id }))).filter(({ it }) => searchText(it).includes(ql))
    : [];
  const cat = activeCat ? MENU.find((c) => c.id === activeCat) : null;

  const itemRow = (it: MenuItem, i = 0, catId?: string) => {
    const key = it.slug ?? it.name;
    const qty = qtyOf(key);
    const desc = ingredientsText(it.ing, locale);
    const loc = it.price ? localPrice(it.price, locale) : null;
    const label = itemName(it.name, locale, catId);
    return (
      <motion.li
        key={key}
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 12) * 0.03 }}
        className={`group flex items-center gap-3 rounded-2xl border border-transparent bg-white/70 px-3.5 py-3 transition-colors ${
          qty > 0 ? "border-red/30 bg-red/5" : "hover:bg-white"
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-display truncate text-lg leading-tight text-ink">{label}</span>
            {it.price && (
              <span className="ml-auto flex shrink-0 flex-col items-end leading-none">
                <span className="font-poster text-sm text-red">{euroPrice(it.price)}</span>
                {loc && <span className="font-poster mt-0.5 text-[0.65rem] text-ink/40">{loc}</span>}
              </span>
            )}
          </div>
          {desc && <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-ink/50">{desc}</p>}
        </div>
        {qty > 0 ? (
          <motion.span layout className="flex shrink-0 items-center gap-1.5">
            <motion.button whileTap={{ scale: 0.85 }} type="button" aria-label="-" onClick={() => dec(key)} className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink/20 text-lg leading-none text-ink active:bg-ink/5">
              −
            </motion.button>
            <motion.span key={qty} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 18 }} className="font-poster w-5 text-center text-ink">
              {qty}
            </motion.span>
            <motion.button whileTap={{ scale: 0.85 }} type="button" aria-label="+" onClick={() => inc(key)} className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink/20 text-lg leading-none text-ink active:bg-ink/5">
              +
            </motion.button>
          </motion.span>
        ) : (
          <motion.button
            whileTap={{ scale: 0.8 }}
            whileHover={{ scale: 1.08, rotate: 90 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
            type="button"
            onClick={() => add({ key, name: it.name, price: it.price ? euroPrice(it.price) : undefined })}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red text-xl leading-none text-cream shadow-[0_4px_14px_rgba(200,30,20,0.35)]"
            aria-label="add"
          >
            ＋
          </motion.button>
        )}
      </motion.li>
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-ink/50"
          />
          <motion.div
            key="sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-[61] flex max-h-[90vh] flex-col rounded-t-[1.75rem] bg-cream md:inset-x-auto md:left-1/2 md:w-[34rem] md:-translate-x-1/2"
          >
            <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-ink/20" />

            {/* nagłówek: strzałka wstecz (gdy w kategorii) + szukajka + zamknij */}
            <div className="flex items-center gap-2 px-4 py-3">
              {cat && !ql && (
                <button
                  type="button"
                  onClick={() => setActiveCat(null)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink/10 text-xl leading-none text-ink"
                  aria-label="back"
                >
                  ←
                </button>
              )}
              <div className="flex flex-1 items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 py-2 transition-shadow focus-within:border-ink/25 focus-within:shadow-[0_0_0_4px_rgba(0,0,0,0.05)]">
                <span className="text-ink/40">🔎</span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={searchPh}
                  className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink/40"
                />
                {q && (
                  <button type="button" onClick={() => setQ("")} className="text-ink/40 hover:text-red">
                    ✕
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red text-lg text-cream"
                aria-label="close"
              >
                ×
              </button>
            </div>

            {/* treść — scrollowalna, bez przewijania tła; widoki przełączają się z animacją */}
            <div className="max-h-[68vh] touch-pan-y overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-1">
              <AnimatePresence mode="wait" initial={false}>
                {ql ? (
                  // wyniki wyszukiwania
                  <motion.div key="search" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                    {searchResults.length === 0 ? (
                      <p className="py-10 text-center text-sm text-ink/50">🔍 {noResults}</p>
                    ) : (
                      <ul className="space-y-1.5">{searchResults.map(({ it, catId }, i) => itemRow(it, i, catId))}</ul>
                    )}
                  </motion.div>
                ) : cat ? (
                  // pozycje wybranej kategorii (wjazd z prawej)
                  <motion.div key={cat.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ type: "spring", stiffness: 320, damping: 34 }}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="text-2xl">{catEmoji(cat.id)}</span>
                      <h3 className="font-display text-2xl text-red">{catTitle(cat.id, locale, cat.title)}</h3>
                    </div>
                    <ul className="space-y-1.5">{cat.items.map((it, i) => itemRow(it, i, cat.id))}</ul>
                  </motion.div>
                ) : (
                  // lista kategorii (wjazd z lewej)
                  <motion.ul key="cats" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ type: "spring", stiffness: 320, damping: 34 }} className="space-y-2">
                    {MENU.map((c, i) => (
                      <motion.li
                        key={c.id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 12) * 0.04 }}
                      >
                        <motion.button
                          whileHover={{ scale: 1.02, x: 4 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                          type="button"
                          onClick={() => setActiveCat(c.id)}
                          className="flex w-full items-center gap-3 rounded-2xl bg-white/70 px-4 py-3.5 text-left shadow-[0_2px_10px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red/10 text-2xl">{catEmoji(c.id)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="font-display block truncate text-xl text-ink">{catTitle(c.id, locale, c.title)}</span>
                            {catKicker(c.id, locale, c.kicker) && <span className="block truncate text-xs text-ink/40">{catKicker(c.id, locale, c.kicker)}</span>}
                          </span>
                          <span className="font-poster flex shrink-0 items-center gap-1 rounded-full bg-ink/5 px-2.5 py-1 text-xs text-ink/50">
                            {c.items.length}
                            <span className="text-red">›</span>
                          </span>
                        </motion.button>
                      </motion.li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Pojedyncza pizza (toast) — delikatnie się buja. */
function HappyPizza() {
  return (
    <motion.div
      className="text-6xl leading-none drop-shadow-lg"
      animate={{ rotate: [-8, 8, -8], y: [0, -4, 0] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      aria-hidden="true"
    >
      🍕
    </motion.div>
  );
}

export default function ReserveWidget() {
  const t = useT();
  const { locale } = useI18n();
  const { orderingEnabled } = useMenu();
  const { items, totalQty, open, setOpen, inc, dec, remove, clear } = useReservation();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ code: string; eta: number } | null>(null);

  // odbiór: „od razu" (jeśli otwarte) albo na wybraną godzinę
  const [slots, setSlots] = useState<Slot[]>([]);
  const [openNow, setOpenNow] = useState(true);
  const [pickupMode, setPickupMode] = useState<"asap" | "time">("asap");
  const [pickupAt, setPickupAt] = useState("");
  const [menuOpen, setMenuOpen] = useState(false); // pop-out kategorii/wyszukiwarki
  const [dayIdx, setDayIdx] = useState(0); // który dzień w wyborze godzin

  // liczone po stronie klienta (Intl/strefa Rzymu) → dopiero po montażu, by nie
  // było niezgodności hydratacji z serwerem (inna strefa czasowa).
  useEffect(() => {
    const s = availableSlots();
    const o = isOpenNow();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSlots(s);
    setOpenNow(o);
    setPickupMode("asap"); // „najszybciej" ZAWSZE domyślnie zaznaczone i dostępne
    if (s.length) setPickupAt(s[0].value);
  }, []);

  // wstępny kierunkowy wg języka (edytowalny). Aktualizuje się przy zmianie
  // języka, dopóki klient nie wpisał jeszcze numeru (samo „+48" można nadpisać).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhone((p) => (!p || /^\+\d{1,4}$/.test(p) ? "+" + (DIAL[locale] ?? "39") : p));
  }, [locale]);

  // po „Dziękujemy" wyśrodkuj widżet, żeby toast + konfetti były widoczne
  // (bez tego strona zostaje przewinięta niżej i trzeba scrollować w górę).
  useEffect(() => {
    if (done && typeof document !== "undefined") {
      smoothScrollTo(document.getElementById("rezerwacja"), { block: "center" });
    }
  }, [done]);

  // Karta otwiera się animacją wysokości, ale framer zamienia `height: "auto"`
  // na KONKRETNĄ liczbę pikseli (positionalValues.height) i nie animuje jej
  // ponownie, gdy cel się nie zmienił. Wysokość zostawała więc taka, jak w
  // chwili otwarcia (tryb „najszybciej", bez kalendarza), a `overflow-hidden`
  // obcinał wszystko, co dochodziło potem — panel z datami i godzinami,
  // notatkę, zgodę i guzik „Wyślij". Po zakończeniu wejścia oddajemy
  // wysokość CSS-owi (height: auto), więc karta rośnie razem z treścią.
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardSettled, setCardSettled] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!open) setCardSettled(false);
  }, [open]);

  // magnetyczne, delikatne wyśrodkowanie formularza przy otwarciu (cały widoczny)
  useEffect(() => {
    if (open && typeof document !== "undefined") {
      const id = window.setTimeout(() => {
        smoothScrollTo(document.getElementById("rezerwacja"), { block: "center" });
      }, 120);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  // ---- panel „Moje zamówienie" (wczytanie / edycja / anulowanie) ----
  const [tab, setTab] = useState<"new" | "manage">("new");
  const [mEmail, setMEmail] = useState("");
  const [mCode, setMCode] = useState("");
  const [mOrder, setMOrder] = useState<null | { code: string; status: string }>(null);
  const [mItems, setMItems] = useState<{ name: string; qty: number; price?: string | null }[]>([]);
  const [mNote, setMNote] = useState("");
  const [mPickupAt, setMPickupAt] = useState("");
  const [mBusy, setMBusy] = useState(false);
  const [mMsg, setMMsg] = useState<string | null>(null);
  const [mSaved, setMSaved] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const fmtIso = (iso: string) => {
    const p = romeParts(new Date(iso));
    return `${pad2(p.hour)}:${pad2(p.minute)} · ${pad2(p.day)}.${pad2(p.month)}`;
  };

  // slots pogrupowane: dzień → obiad/kolacja (do siatki pastylek)
  const groupedSlots = useMemo(() => {
    const byDay = new Map<string, { today: boolean; date: string; lunch: Slot[]; dinner: Slot[] }>();
    for (const s of slots) {
      const key = s.today ? "today" : s.date;
      if (!byDay.has(key)) byDay.set(key, { today: s.today, date: s.date, lunch: [], dinner: [] });
      byDay.get(key)![s.window].push(s);
    }
    return Array.from(byDay.values());
  }, [slots]);

  // siatka godzin — TYLKO jeden wybrany dzień (przełączasz datę u góry)
  const renderSlots = (value: string, onPick: (v: string) => void) => {
    if (groupedSlots.length === 0) {
      return (
        <div className="mt-2 rounded-2xl border-2 border-ink/15 bg-cream p-3">
          <p className="font-poster text-xs uppercase tracking-wide text-ink/50">{t.reserve.closedNote}</p>
        </div>
      );
    }
    const day = groupedSlots[Math.min(dayIdx, groupedSlots.length - 1)];
    return (
      <div className="mt-2 rounded-2xl border-2 border-ink/15 bg-cream p-3">
        {/* przełącznik daty — zawijany, nie przewijany w poziomie: na wąskim
            telefonie trzecia data chowała się poza krawędzią panelu i wyglądała,
            jakby kalendarza nie było */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {groupedSlots.map((d, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setDayIdx(i)}
              className={`font-poster shrink-0 rounded-full border-2 px-3 py-1.5 text-xs uppercase tracking-wide transition-colors ${
                i === dayIdx ? "border-red bg-red text-cream" : "border-ink/15 text-ink/70"
              }`}
            >
              {d.today ? `📅 ${d.date}` : d.date}
            </button>
          ))}
        </div>
        {(["lunch", "dinner"] as const).map((w) =>
          day[w].length > 0 ? (
            <div key={w} className="mb-2">
              <div className="font-poster mb-1.5 text-xs uppercase tracking-wide text-ink/50">
                {w === "lunch" ? `🍝 ${t.reserve.lunch}` : `🌙 ${t.reserve.dinner}`}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {day[w].map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => onPick(s.value)}
                    className={`rounded-xl border-2 px-2 py-2 font-poster text-sm tracking-wide transition-colors ${
                      value === s.value ? "border-red bg-red text-cream" : "border-ink/15 text-ink hover:border-red"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null
        )}
      </div>
    );
  };

  const loadOrder = async (codeArg?: string, emailArg?: string) => {
    const code = (codeArg ?? mCode).trim();
    const em = (emailArg ?? mEmail).trim();
    if (!code || !EMAIL_RE.test(em) || mBusy) return;
    setMBusy(true);
    setMMsg(null);
    setMSaved(false);
    try {
      const r = await fetch("/api/order/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, email: em }),
      });
      const j = await r.json();
      if (j.ok) {
        setMOrder({ code: j.order.code, status: j.order.status });
        setMItems(Array.isArray(j.order.items) ? j.order.items : []);
        setMNote(j.order.note ?? "");
        setMPickupAt(j.order.pickup_at ?? "");
      } else {
        setMOrder(null);
        setMMsg(t.reserve.notFound);
      }
    } catch {
      setMMsg(t.reserve.notFound);
    } finally {
      setMBusy(false);
    }
  };

  const mInc = (i: number) => setMItems((cur) => cur.map((l, idx) => (idx === i ? { ...l, qty: l.qty + 1 } : l)));
  const mDec = (i: number) =>
    setMItems((cur) => cur.flatMap((l, idx) => (idx === i ? (l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []) : [l])));
  const mRemove = (i: number) => setMItems((cur) => cur.filter((_, idx) => idx !== i));

  const saveOrder = async () => {
    if (!mOrder || mBusy) return;
    setMBusy(true);
    setMMsg(null);
    setMSaved(false);
    try {
      const r = await fetch("/api/order/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: mOrder.code, email: mEmail.trim(), items: mItems, note: mNote, pickup_at: mPickupAt || null }),
      });
      const j = await r.json();
      if (j.ok) {
        setMSaved(true);
        if (j.order) setMOrder({ code: j.order.code, status: j.order.status });
      } else {
        setMMsg(j.error === "locked" ? t.reserve.lockedMsg : t.reserve.notFound);
      }
    } catch {
      setMMsg(t.reserve.notFound);
    } finally {
      setMBusy(false);
    }
  };

  const cancelOrder = async () => {
    if (!mOrder || mBusy) return;
    setConfirmOpen(false);
    setMBusy(true);
    setMMsg(null);
    try {
      const r = await fetch("/api/order/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: mOrder.code, email: mEmail.trim() }),
      });
      const j = await r.json();
      if (j.ok) {
        setMOrder({ code: mOrder.code, status: "cancelled" });
        setMMsg(t.reserve.cancelledMsg);
      } else {
        setMMsg(j.error === "locked" ? t.reserve.lockedMsg : t.reserve.notFound);
      }
    } catch {
      setMMsg(t.reserve.notFound);
    } finally {
      setMBusy(false);
    }
  };

  const forgotCode = async () => {
    if (!EMAIL_RE.test(mEmail.trim()) || mBusy) return;
    setMBusy(true);
    setMMsg(null);
    try {
      // wysyła na e-mail ładną listę WSZYSTKICH zamówień (numery, daty, pozycje, status)
      await fetch("/api/order/remind", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: mEmail.trim() }),
      });
      setMMsg(t.reserve.forgotSent);
    } catch {
      /* ignoruj */
    } finally {
      setMBusy(false);
    }
  };

  // link z e-maila: /?order=CODE&email=... → otwórz panel i wczytaj
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const oc = sp.get("order");
    const oe = sp.get("email");
    if (oc && oe) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setOpen(true);
      setTab("manage");
      setMCode(oc);
      setMEmail(oe);
      /* eslint-enable react-hooks/set-state-in-effect */
      void loadOrder(oc, oe);
      // przewiń do sekcji rezerwacji (po otwarciu panelu)
      setTimeout(() => {
        smoothScrollTo(document.getElementById("rezerwacja"));
      }, 250);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // weryfikacja e-mail
  const ver = VER[locale] ?? VER.en;
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [vcode, setVcode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [verMsg, setVerMsg] = useState<string | null>(null);
  const [verBad, setVerBad] = useState(false);
  const [blockedGuest, setBlockedGuest] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [guestToast, setGuestToast] = useState<null | { type: "welcome" | "blocked"; name?: string | null; reason?: string | null }>(null);

  // sprawdź gościa po weryfikacji e-maila → toast powitalny / blokada
  const checkGuest = async (mail: string) => {
    try {
      const r = await fetch(`/api/order/check-guest?email=${encodeURIComponent(mail)}`);
      const j = await r.json();
      if (!j?.ok) return;
      if (j.blocked) {
        setBlockedGuest(true);
        setGuestToast({ type: "blocked", reason: j.reason });
      } else if (j.returning) {
        setBlockedGuest(false);
        setGuestToast({ type: "welcome", name: j.name });
        window.setTimeout(() => setGuestToast(null), 6000);
      }
    } catch {
      /* ignoruj */
    }
  };

  const sendCode = async () => {
    if (!EMAIL_RE.test(email.trim()) || sendingCode) return;
    setSendingCode(true);
    setVerMsg(null);
    try {
      const r = await fetch("/api/verify/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale }),
      });
      const j = await r.json();
      if (j.ok) {
        setCodeSent(true);
        setVerMsg(ver.sent);
      }
    } catch {
      /* ignoruj */
    } finally {
      setSendingCode(false);
    }
  };

  const checkCode = async () => {
    if (!vcode.trim() || verifying) return;
    setVerifying(true);
    setVerMsg(null);
    try {
      const r = await fetch("/api/verify/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: vcode.trim() }),
      });
      const j = await r.json();
      if (j.verified) {
        setVerified(true);
        setVerBad(false);
        setVerMsg(ver.ok);
        void checkGuest(email.trim());
      } else {
        setVerBad(true);
        setVerMsg(ver.wrong);
      }
    } catch {
      /* ignoruj */
    } finally {
      setVerifying(false);
    }
  };

  const canSend =
    phone.replace(/\D/g, "").length >= 8 &&
    totalQty > 0 &&
    !sending &&
    verified &&
    !blockedGuest &&
    acceptedTerms &&
    // „od razu" zawsze dozwolone (także poza godzinami otwarcia)
    (pickupMode === "asap" ? true : !!pickupAt);

  const goToMenu = () => setMenuOpen(true);

  const submit = async () => {
    if (!canSend) return;
    setSending(true);
    const code = makeCode();

    // czas przygotowania + zaplanowane powiadomienie kuchni
    const scheduled = pickupMode === "time" && !!pickupAt;
    const pickupDate = scheduled ? new Date(pickupAt) : null;
    const pickupMin = pickupDate ? romeParts(pickupDate).minutes : undefined;
    const eta = estimatePrep(totalQty, pickupMin);
    const notifyAt = scheduled && pickupDate ? new Date(pickupDate.getTime() - eta * 60000) : null;

    // uwagi klienta → włoski dla kuchni. Gdy tłumaczone: pokazujemy tłumaczenie,
    // a pod nim oryginał w nawiasie z kodem języka źródłowego, np. "(PL: ...)".
    const rawNote = note.trim();
    let noteIt: string | null = null;
    if (rawNote) {
      if (locale === "it") {
        noteIt = rawNote;
      } else {
        let translated = rawNote;
        try {
          const tr = await fetch("/api/translate", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: rawNote, to: "it" }),
          });
          const tj = await tr.json();
          if (tj.ok) translated = tj.text as string;
        } catch {
          /* tłumacz offline — zostaje oryginał */
        }
        noteIt = `${translated}\n(${locale.toUpperCase()}: ${rawNote})`;
      }
    }

    // gotowe teksty dla webhooka (Telegram/WhatsApp/e-mail właściciela)
    const pad = (n: number) => String(n).padStart(2, "0");
    const itemsArr = items.map((l) => ({ name: l.name, qty: l.qty, price: l.price ?? null }));
    const itemsText = items.map((l) => `${l.qty}× ${l.name}`).join(", ");
    const custName = name.trim();
    const phoneFull = phone.trim(); // pełny numer z „+" (edytowalny kierunkowy)
    // godzina odbioru tylko gdy „na godzinę"; dla „od razu" — pomijamy linię
    const scheduledLabel = pickupDate
      ? `${pad(romeParts(pickupDate).day)}.${pad(romeParts(pickupDate).month)} ${pad(romeParts(pickupDate).hour)}:${pad(romeParts(pickupDate).minute)}`
      : null;
    const pickupLabel = scheduledLabel ?? "Subito"; // pole dla Make (webhook)

    // ładne wiadomości: linijka po linijce, z emotkami, puste pola pomijane
    const tgLines = [`🍕 Nuovo ordine #${code}`, "━━━━━━━━━━", `🧾 ${itemsText}`, `👤 ${custName || "—"}`, `📞 ${phoneFull}`];
    if (scheduledLabel) tgLines.push(`🕒 Ritiro: ${scheduledLabel}`);
    if (noteIt) tgLines.push(`💬 Note: ${noteIt}`);
    const telegramText = tgLines.join("\n");

    // WhatsApp: czytelnie, jedno pod drugim (każda pozycja w osobnej linii)
    const itemsLines = items.map((l) => `• ${l.qty}× ${l.name}`).join("\n");
    const waParts = [
      `🍕 *Nuovo ordine #${code}*`,
      `━━━━━━━━━━`,
      itemsLines,
      ``,
      `👤 ${custName || "—"}`,
      `📞 ${phoneFull}`,
      `🕒 Ritiro: ${scheduledLabel ?? "Subito"}`,
    ];
    if (noteIt) waParts.push(`💬 Note: ${noteIt}`); // zachowaj nowe linie: oryginał w nawiasie od nowej linijki
    waParts.push(`━━━━━━━━━━`, `👉 Controlla in *admin* o su *Telegram*`);
    const whatsappText = waParts.join("\n");

    const owner = renderOwnerEmail({
      code,
      items: itemsArr,
      pickupLabel: scheduledLabel ?? undefined, // brak = nie pokazuj „Ritiro"
      name: custName || null,
      phone: phoneFull,
      note: noteIt,
      eta,
    });

    const payload = {
      code,
      customer_name: custName || null,
      phone: phoneFull,
      email: email.trim() || null,
      items: itemsArr,
      note: rawNote || null,
      note_it: noteIt,
      status: scheduled ? "scheduled" : "pending",
      eta_min: eta,
      lang: locale, // język klienta → e-maile w jego języku
      wants_time: scheduled,
      pickup_at: pickupDate ? pickupDate.toISOString() : null,
      // kiedy kuchnia ma dostać zgłoszenie: dla „od razu" — teraz; dla godziny —
      // pickup - czas przygotowania (Make cron pilnuje statusu 'scheduled').
      notify_at: notifyAt ? notifyAt.toISOString() : new Date().toISOString(),
    };
    try {
      if (supabase) await supabase.from("orders").insert(payload);
    } catch {
      /* baza offline — i tak potwierdzamy rezerwację użytkownikowi */
    }
    // best-effort: dane o kliencie (urządzenie/źródło/czas). Osobny update, żeby
    // brak migracji 0011 NIGDY nie zablokował zapisu samego zamówienia.
    try {
      if (supabase && typeof window !== "undefined" && typeof navigator !== "undefined") {
        const ua = navigator.userAgent || "";
        const device = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|Android|iPhone/i.test(ua) ? "Telefon" : "Komputer";
        let source = "Diretto";
        const ref = document.referrer;
        if (ref) {
          try {
            const h = new URL(ref).hostname;
            if (h && h !== window.location.hostname) source = h.replace(/^www\./, "");
          } catch {
            /* ignore */
          }
        }
        const secondsOnSite = Math.max(0, Math.round(performance.now() / 1000));
        void supabase
          .from("orders")
          .update({ device, source, seconds_on_site: secondsOnSite, user_agent: ua.slice(0, 400) })
          .eq("code", code)
          .then(() => {});
      }
    } catch {
      /* brak kolumn (migracja nie uruchomiona) — pomijamy bez wpływu na zamówienie */
    }
    // wyślij zamówienie do Make.com (jeśli skonfigurowano webhook) — uruchamia
    // scenariusz: e-mail z kodem / powiadomienie Telegram itd.
    try {
      const hook = process.env.NEXT_PUBLIC_MAKE_ORDER_WEBHOOK;
      if (hook) {
        // gotowy temat + HTML e-maila „przyjęte" PROSTO w payloadzie —
        // w Make mapujesz {{emailSubject}} / {{emailHtml}} z modułu Webhook.
        const manageUrl =
          payload.email && typeof window !== "undefined"
            ? `${window.location.origin}/?order=${encodeURIComponent(code)}&email=${encodeURIComponent(payload.email)}`
            : undefined;
        const { subject, html } = renderEmail("received", locale, {
          code,
          items: payload.items,
          eta,
          manageUrl,
        });
        void fetch(hook, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...payload,
            event: "order",
            verified,
            emailSubject: subject,
            emailHtml: html,
            items_text: itemsText,
            pickup_label: pickupLabel,
            telegramText,
            whatsappText,
            ownerSubject: owner.subject,
            ownerHtml: owner.html,
          }),
        }).catch(() => {});
      }
    } catch {
      /* ignoruj */
    }
    setSending(false);
    setDone({ code, eta });
    clear();
  };

  const reset = () => {
    setDone(null);
    setName("");
    setPhone("");
    setEmail("");
    setNote("");
    setOpen(false);
    setCodeSent(false);
    setVcode("");
    setVerified(false);
    setVerMsg(null);
  };

  // „Ordina & Ritira" wyłączone w adminie → cała sekcja znika ze strony
  // (early return DOPIERO tutaj — wszystkie hooki powyżej już wywołane)
  if (!orderingEnabled) return null;

  return (
    <section id="rezerwacja" data-stop className="scroll-mt-24 bg-cream-soft py-16 md:py-24">
      <AnimatePresence>{done && <Confetti key="confetti" />}</AnimatePresence>

      {/* toast powracającego / zablokowanego gościa */}
      <AnimatePresence>
        {guestToast && (
          <motion.div
            key="guest-toast"
            initial={{ opacity: 0, y: -24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 340, damping: 24 }}
            className="fixed inset-x-0 top-4 z-[70] mx-auto w-[min(92vw,26rem)]"
          >
            {guestToast.type === "welcome" ? (
              <div className="flex items-center gap-3 rounded-2xl bg-[#3f8a46] px-4 py-3 text-cream shadow-[0_12px_36px_rgba(0,0,0,0.25)]">
                <span className="text-2xl">🍕</span>
                <p className="font-poster text-sm">
                  {(GT[locale] ?? GT.en).welcome}
                  {guestToast.name ? `, ${guestToast.name}` : ""} — {(GT[locale] ?? GT.en).back}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-red px-4 py-3 text-cream shadow-[0_12px_36px_rgba(0,0,0,0.3)]">
                <div className="flex items-start gap-2">
                  <span className="text-xl">⚠️</span>
                  <div>
                    <p className="font-display text-lg leading-tight">{(GT[locale] ?? GT.en).blockedTitle}</p>
                    <p className="mt-1 text-xs leading-snug text-cream/90">
                      {(GT[locale] ?? GT.en).blockedText}
                      {guestToast.reason ? ` (${guestToast.reason})` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold">
                      <a href="mailto:info@spabinext.com" className="underline underline-offset-2">info@spabinext.com</a>
                      <a href="tel:+390789755566" className="underline underline-offset-2">+39 0789 755566</a>
                    </div>
                  </div>
                  <button type="button" onClick={() => setGuestToast(null)} aria-label="close" className="ml-auto text-cream/70">×</button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="shell">
        <div className="mx-auto max-w-lg">
          {!open && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="pill mx-auto flex px-10 py-4 text-lg"
              >
                {t.reserve.label}
                {totalQty > 0 && (
                  <span className="ml-3 grid h-6 min-w-6 place-items-center rounded-full bg-cream px-1 text-sm text-red">
                    {totalQty}
                  </span>
                )}
              </button>
              <p className="font-poster mx-auto mt-3 max-w-md text-sm uppercase tracking-wide text-ink/55">
                {t.reserve.note}
              </p>
            </div>
          )}

          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                ref={cardRef}
                layout
                initial={{ opacity: 0, height: 0, scaleY: 0.6 }}
                animate={cardSettled ? { opacity: 1, scaleY: 1 } : { opacity: 1, height: "auto", scaleY: 1 }}
                exit={{ opacity: 0, height: 0, scaleY: 0.6 }}
                onAnimationComplete={() => {
                  // odpala się TAKŻE po zwinięciu karty — wtedy nic nie robimy,
                  // żeby kolejne otwarcie znów się rozwinęło animacją
                  if (!open) return;
                  setCardSettled(true);
                  if (cardRef.current) cardRef.current.style.height = "auto";
                }}
                style={{ transformOrigin: "top" }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative overflow-hidden rounded-[1.75rem] bg-cream-soft shadow-[0_20px_60px_rgba(0,0,0,0.18)] ring-1 ring-ink/10"
              >
                {/* nakładka ładowania (formularz się ściąga, filmik na środku) */}
                <LoadingOverlay show={sending || mBusy} />

                {/* GÓRA — zostaje etykieta */}
                <div className="flex items-center justify-between bg-red px-6 py-4 text-cream">
                  <span className="font-display text-2xl leading-none">{t.reserve.label}</span>
                  <button
                    type="button"
                    aria-label="close"
                    onClick={() => (done ? reset() : setOpen(false))}
                    className="grid h-8 w-8 place-items-center rounded-full bg-cream/20 text-lg leading-none"
                  >
                    ×
                  </button>
                </div>

                {!done && (
                  <div className="flex gap-1 bg-cream-soft px-4 pt-3">
                    <button
                      type="button"
                      onClick={() => setTab("new")}
                      className={`font-poster rounded-t-xl px-4 py-2 text-sm uppercase tracking-wide transition-colors ${
                        tab === "new" ? "bg-cream text-red" : "text-ink/50"
                      }`}
                    >
                      {t.reserve.newTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("manage")}
                      className={`font-poster rounded-t-xl px-4 py-2 text-sm uppercase tracking-wide transition-colors ${
                        tab === "manage" ? "bg-cream text-red" : "text-ink/50"
                      }`}
                    >
                      {t.reserve.manageTab}
                    </button>
                  </div>
                )}

                <AnimatePresence mode="wait" initial={false}>
                  {done ? (
                    <motion.div
                      key="toast"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center gap-3 p-8 text-center"
                    >
                      <HappyPizza />
                      <h3 className="font-display text-4xl text-red">{t.reserve.thanks}</h3>
                      <p className="font-poster text-base normal-case tracking-wide text-ink/75">
                        {t.reserve.thanksNote}
                      </p>
                      <div className="mt-2 flex flex-wrap justify-center gap-3">
                        <span className="rounded-full bg-yellow px-4 py-2 font-poster text-sm uppercase tracking-wide text-ink">
                          {t.reserve.eta}: ~{done.eta} {t.reserve.min}
                        </span>
                        <span className="rounded-full border-2 border-ink/20 px-4 py-2 font-poster text-sm uppercase tracking-wide text-ink/80">
                          {t.reserve.code}: {done.code}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={reset}
                        className="font-poster mt-3 text-sm uppercase tracking-wide text-red underline underline-offset-4"
                      >
                        {t.reserve.again}
                      </button>
                    </motion.div>
                  ) : tab === "manage" ? (
                    <motion.div
                      key="manage"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="p-6"
                    >
                      <p className="font-poster mb-3 text-sm normal-case tracking-wide text-ink/60">
                        {t.reserve.manageIntro}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          value={mEmail}
                          onChange={(e) => setMEmail(e.target.value)}
                          type="email"
                          inputMode="email"
                          placeholder={t.reserve.email}
                          className="rounded-full border-2 border-ink/15 bg-cream px-4 py-2.5 text-ink outline-none focus:border-red"
                        />
                        <div className="flex gap-2">
                          <input
                            value={mCode}
                            onChange={(e) => setMCode(e.target.value.replace(/\D/g, "").slice(0, 5))}
                            inputMode="numeric"
                            maxLength={5}
                            placeholder={t.reserve.manageCodePh}
                            className="min-w-0 flex-1 rounded-full border-2 border-ink/15 bg-cream px-4 py-2.5 text-center tracking-[0.2em] text-ink outline-none focus:border-red"
                          />
                          <button
                            type="button"
                            onClick={() => loadOrder()}
                            disabled={mBusy || !mCode || !EMAIL_RE.test(mEmail.trim())}
                            className="shrink-0 rounded-full bg-ink px-4 py-2.5 font-poster text-sm uppercase tracking-wide text-cream transition-opacity disabled:opacity-40"
                          >
                            {mBusy ? "…" : t.reserve.manageLoad}
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={forgotCode}
                        disabled={mBusy || !EMAIL_RE.test(mEmail.trim())}
                        className="font-poster mt-2 text-xs uppercase tracking-wide text-red underline underline-offset-4 disabled:opacity-40"
                      >
                        {t.reserve.forgotCode}
                      </button>

                      {mMsg && (
                        <p className="font-poster mt-2 text-xs uppercase tracking-wide text-ink/60">{mMsg}</p>
                      )}

                      {mOrder && mOrder.status !== "cancelled" && (
                        <div className="mt-4 border-t border-ink/10 pt-4">
                          <span className="font-poster text-sm uppercase tracking-wide text-ink/70">
                            {t.reserve.yourOrder} · #{mOrder.code}
                          </span>
                          <ul className="mt-3 space-y-2">
                            {mItems.map((l, i) => (
                              <li key={i} className="flex items-center gap-3 rounded-2xl bg-cream px-3 py-2">
                                <span className="font-display min-w-0 flex-1 truncate text-lg text-ink">{itemName(l.name, locale)}</span>
                                <div className="flex shrink-0 items-center gap-2">
                                  <button
                                    type="button"
                                    aria-label="-"
                                    onClick={() => mDec(i)}
                                    className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink/20 leading-none text-ink"
                                  >
                                    −
                                  </button>
                                  <span className="font-poster w-5 text-center text-ink">{l.qty}</span>
                                  <button
                                    type="button"
                                    aria-label="+"
                                    onClick={() => mInc(i)}
                                    className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink/20 leading-none text-ink"
                                  >
                                    +
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="remove"
                                    onClick={() => mRemove(i)}
                                    className="ml-1 text-ink/40 hover:text-red"
                                  >
                                    ×
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setMPickupAt("")}
                                className={`rounded-full border-2 px-4 py-2 font-poster text-sm uppercase tracking-wide transition-colors ${
                                  mPickupAt === "" ? "border-red bg-red text-cream" : "border-ink/15 text-ink"
                                }`}
                              >
                                {t.reserve.asap}
                              </button>
                              {mPickupAt && !slots.some((s) => s.value === mPickupAt) && (
                                <span className="font-poster text-xs uppercase tracking-wide text-ink/60">
                                  ✓ {fmtIso(mPickupAt)}
                                </span>
                              )}
                            </div>
                            {renderSlots(mPickupAt, setMPickupAt)}
                          </div>

                          <textarea
                            value={mNote}
                            onChange={(e) => setMNote(e.target.value)}
                            rows={2}
                            placeholder={t.reserve.noteField}
                            className="mt-3 w-full resize-none rounded-2xl border-2 border-ink/15 bg-cream px-4 py-2.5 text-ink outline-none focus:border-red"
                          />

                          <div className="mt-4 flex gap-2">
                            <button
                              type="button"
                              onClick={saveOrder}
                              disabled={mBusy}
                              className="flex-1 rounded-full bg-red px-6 py-3 font-poster text-base uppercase tracking-wide text-cream transition-opacity disabled:opacity-40"
                            >
                              {mBusy ? <LoadingDots /> : mSaved ? t.reserve.saved : t.reserve.saveChanges}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmOpen(true)}
                              disabled={mBusy}
                              className="shrink-0 rounded-full border-2 border-red px-4 py-3 font-poster text-xs uppercase tracking-wide text-red transition-colors hover:bg-red hover:text-cream disabled:opacity-40"
                            >
                              {t.reserve.cancelOrder}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* POP-OUT potwierdzenia anulowania */}
                      <AnimatePresence>
                        {confirmOpen && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setConfirmOpen(false)}
                            className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4 backdrop-blur-sm"
                          >
                            <motion.div
                              initial={{ scale: 0.9, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.9, opacity: 0 }}
                              onClick={(e) => e.stopPropagation()}
                              className="relative w-full max-w-sm rounded-3xl bg-cream-soft p-6 text-center shadow-2xl"
                            >
                              <button
                                type="button"
                                aria-label="close"
                                onClick={() => setConfirmOpen(false)}
                                className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-ink/10 text-lg leading-none text-ink"
                              >
                                ×
                              </button>
                              <div className="text-4xl">🗑️</div>
                              <h3 className="font-display mt-2 text-2xl text-red">{t.reserve.cancelConfirm}</h3>
                              {mOrder && (
                                <p className="font-poster mt-1 text-sm uppercase tracking-wide text-ink/50">
                                  #{mOrder.code}
                                </p>
                              )}
                              <div className="mt-5 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setConfirmOpen(false)}
                                  className="flex-1 rounded-full border-2 border-ink/20 px-4 py-3 font-poster text-sm uppercase tracking-wide text-ink"
                                >
                                  {t.reserve.keep}
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelOrder}
                                  disabled={mBusy}
                                  className="flex-1 rounded-full bg-red px-4 py-3 font-poster text-sm uppercase tracking-wide text-cream disabled:opacity-40"
                                >
                                  {t.reserve.cancelOrder}
                                </button>
                              </div>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {mOrder && mOrder.status === "cancelled" && (
                        <p className="font-poster mt-4 text-sm uppercase tracking-wide text-red">
                          {t.reserve.cancelledMsg}
                        </p>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="p-6"
                    >
                      {/* ŚRODEK — krótki formularz */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={t.reserve.name}
                          className="rounded-full border-2 border-ink/15 bg-cream px-4 py-2.5 text-ink outline-none focus:border-red"
                        />
                        <input
                          value={phone}
                          onChange={(e) => setPhone(normalizePhone(e.target.value))}
                          inputMode="tel"
                          placeholder="+48 123 456 789"
                          className="rounded-full border-2 border-ink/15 bg-cream px-4 py-2.5 text-ink outline-none focus:border-red"
                        />
                      </div>

                      {/* e-mail + wyślij kod weryfikacyjny */}
                      <div className="mt-3 flex gap-2">
                        <input
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setVerified(false);
                            setCodeSent(false);
                            setVerMsg(null);
                            setVerBad(false);
                          }}
                          inputMode="email"
                          type="email"
                          placeholder={t.reserve.email}
                          disabled={verified}
                          className="min-w-0 flex-1 rounded-full border-2 border-ink/15 bg-cream px-4 py-2.5 text-ink outline-none focus:border-red disabled:opacity-70"
                        />
                        <button
                          type="button"
                          onClick={sendCode}
                          disabled={sendingCode || verified || !EMAIL_RE.test(email.trim())}
                          className="shrink-0 rounded-full bg-ink px-4 py-2.5 font-poster text-sm uppercase tracking-wide text-cream transition-opacity disabled:opacity-40"
                        >
                          {verified ? "✓" : sendingCode ? "…" : ver.sendCode}
                        </button>
                      </div>

                      {codeSent && !verified && (
                        <div className="mt-2 flex gap-2">
                          <input
                            value={vcode}
                            onChange={(e) => {
                              setVcode(e.target.value.replace(/\D/g, "").slice(0, 5));
                              setVerBad(false);
                            }}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="one-time-code"
                            name="otp"
                            maxLength={5}
                            placeholder={ver.codePh}
                            className={`min-w-0 flex-1 rounded-full border-2 bg-cream px-4 py-2.5 text-center tracking-[0.3em] text-ink outline-none ${
                              verBad ? "border-red bg-red/5" : "border-ink/15 focus:border-red"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={checkCode}
                            disabled={verifying || vcode.length < 5}
                            className="shrink-0 rounded-full bg-red px-4 py-2.5 font-poster text-sm uppercase tracking-wide text-cream transition-opacity disabled:opacity-40"
                          >
                            {verifying ? "…" : ver.verify}
                          </button>
                        </div>
                      )}
                      {codeSent && !verified && (
                        <button
                          type="button"
                          onClick={sendCode}
                          disabled={sendingCode}
                          className="font-poster mt-1.5 text-xs uppercase tracking-wide text-red underline underline-offset-4 disabled:opacity-40"
                        >
                          {sendingCode ? "…" : ver.resend}
                        </button>
                      )}
                      {verMsg && (
                        <p
                          className={`font-poster mt-1.5 tracking-wide ${
                            verified
                              ? "text-xs uppercase text-[#3f8a46]"
                              : verBad
                              ? "text-sm font-bold uppercase text-red"
                              : "text-xs uppercase text-ink/55"
                          }`}
                        >
                          {verBad ? `⚠ ${verMsg}` : verMsg}
                        </p>
                      )}

                      {/* wybrane pozycje */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between">
                          <span className="font-poster text-sm uppercase tracking-wide text-ink/70">
                            {t.reserve.yourOrder}
                          </span>
                          <button
                            type="button"
                            onClick={goToMenu}
                            className="font-poster text-sm uppercase tracking-wide text-red underline underline-offset-4"
                          >
                            {t.reserve.chooseFromMenu} →
                          </button>
                        </div>

                        {items.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => setMenuOpen(true)}
                            className="font-poster mt-3 w-full rounded-2xl border-2 border-dashed border-ink/25 px-4 py-4 text-center text-sm normal-case tracking-wide text-ink/50 transition-colors hover:border-red hover:text-red"
                          >
                            {t.reserve.empty}
                          </button>
                        ) : (
                          <ul className="mt-3 space-y-2">
                            {items.map((l) => (
                              <li
                                key={l.key}
                                className="flex items-center gap-3 rounded-2xl bg-cream px-3 py-2"
                              >
                                <span className="font-display min-w-0 flex-1 truncate text-lg text-ink">
                                  {itemName(l.name, locale)}
                                </span>
                                <div className="flex shrink-0 items-center gap-2">
                                  <button
                                    type="button"
                                    aria-label="-"
                                    onClick={() => dec(l.key)}
                                    className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink/20 leading-none text-ink"
                                  >
                                    −
                                  </button>
                                  <span className="font-poster w-5 text-center text-ink">{l.qty}</span>
                                  <button
                                    type="button"
                                    aria-label="+"
                                    onClick={() => inc(l.key)}
                                    className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink/20 leading-none text-ink"
                                  >
                                    +
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="remove"
                                    onClick={() => remove(l.key)}
                                    className="ml-1 text-ink/40 hover:text-red"
                                  >
                                    ×
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                        {items.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setMenuOpen(true)}
                            className="font-poster mt-2 w-full rounded-2xl border-2 border-dashed border-ink/25 px-4 py-3 text-center text-sm normal-case tracking-wide text-ink/60 transition-colors hover:border-red hover:text-red"
                          >
                            ＋ {t.reserve.chooseFromMenu}
                          </button>
                        )}
                      </div>

                      {/* ODBIÓR — od razu / na godzinę */}
                      <div className="mt-4">
                        <span className="font-poster text-sm uppercase tracking-wide text-ink/70">
                          {t.reserve.pickup}
                        </span>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPickupMode("asap")}
                            className={`rounded-full border-2 px-4 py-2.5 font-poster text-sm uppercase tracking-wide transition-colors ${
                              pickupMode === "asap" ? "border-red bg-red text-cream" : "border-ink/15 text-ink"
                            }`}
                          >
                            {t.reserve.asap}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPickupMode("time")}
                            className={`rounded-full border-2 px-4 py-2.5 font-poster text-sm uppercase tracking-wide transition-colors ${
                              pickupMode === "time" ? "border-red bg-red text-cream" : "border-ink/15 text-ink"
                            }`}
                          >
                            {t.reserve.scheduled}
                          </button>
                        </div>

                        {pickupMode === "asap" ? (
                          <p className="font-poster mt-2 text-xs normal-case tracking-wide text-ink/55">
                            {openNow ? t.reserve.asapNote : t.reserve.closedNote}
                          </p>
                        ) : (
                          renderSlots(pickupAt, setPickupAt)
                        )}
                      </div>

                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={t.reserve.noteField}
                        rows={2}
                        className="mt-3 w-full resize-none rounded-2xl border-2 border-ink/15 bg-cream px-4 py-2.5 text-ink outline-none focus:border-red"
                      />

                      {/* zgoda na regulamin — wymagana przed wysłaniem */}
                      <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm text-ink/70">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => setAcceptedTerms(e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-red"
                        />
                        <span>
                          {(TERMS_TXT[locale] ?? TERMS_TXT.en).pre}{" "}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              window.dispatchEvent(new CustomEvent("spabi-open-legal", { detail: { tab: "terms" } }));
                            }}
                            className="font-bold text-red underline underline-offset-2"
                          >
                            {(TERMS_TXT[locale] ?? TERMS_TXT.en).link}
                          </button>
                        </span>
                      </label>

                      {/* DÓŁ — Wyślij */}
                      <button
                        type="button"
                        onClick={submit}
                        disabled={!canSend}
                        className="mt-3 w-full rounded-full bg-red px-8 py-3.5 font-poster text-lg uppercase tracking-wide text-cream transition-opacity disabled:opacity-40"
                      >
                        {sending ? <LoadingDots /> : t.reserve.send}
                      </button>
                      {!verified && (
                        <p className="font-poster mt-2 text-center text-xs uppercase tracking-wide text-ink/50">
                          {ver.verifyFirst}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <MenuPopout
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        searchPh={t.menuUx.search}
        noResults={t.menuUx.noResults}
      />
    </section>
  );
}
