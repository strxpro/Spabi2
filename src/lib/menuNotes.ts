import type { Locale } from "@/i18n/config";

// ============================================================
// Dopiski przy pozycjach menu (pole `note`) — tłumaczenie 1:1
// po treści włoskiej z karty.
//
// Dwa poziomy:
//  1) NOTES  — dopasowanie CAŁEGO dopisku (klucz = dokładny tekst z karty),
//  2) FRAGMENTS — podmiana fragmentów wewnątrz dopisku. Dzięki temu długie
//     opisy win („Cantina Mesa · Carignano del Sulcis DOC · bicchiere /
//     bottiglia 0,75 lt") tłumaczą się bez wpisywania każdej kombinacji:
//     nazwy własne (winnica, apelacja, styl piwa) zostają, a zmienia się
//     tylko część opisowa (kieliszek / butelka, pojemność).
//
// Czego nie ma w słownikach, zostaje bez zmian.
// Kolejność pól: it, pl, en, es, fr, de.
// ============================================================

type L6 = Record<Locale, string>;
const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({ it, pl, en, es, fr, de });

const NOTES: Record<string, L6> = {
  "per due persone": t("per due persone", "dla dwóch osób", "for two", "para dos personas", "pour deux personnes", "für zwei Personen"),
  "cad.": t("cad.", "za szt.", "each", "c/u", "pièce", "pro Stück"),
  "fettine scelte": t("fettine scelte", "wyborowe plastry", "select slices", "filetes selectos", "tranches sélectionnées", "ausgewählte Scheiben"),
  "home made": t("home made", "domowej roboty", "home made", "casero", "fait maison", "hausgemacht"),
  "con vodka": t("con vodka", "z wódką", "with vodka", "con vodka", "à la vodka", "mit Wodka"),
  "con grappa": t("con grappa", "z grappą", "with grappa", "con grappa", "à la grappa", "mit Grappa"),
  "dalla Sardegna": t("dalla Sardegna", "z Sardynii", "from Sardinia", "de Cerdeña", "de Sardaigne", "aus Sardinien"),
  "rispetto a quella STD": t(
    "rispetto a quella STD",
    "względem standardowej",
    "compared to the standard one",
    "respecto a la estándar",
    "par rapport à la standard",
    "gegenüber der Standard-Variante"
  ),
};

/**
 * Fragmenty podmieniane wewnątrz dopisku. KOLEJNOŚĆ MA ZNACZENIE —
 * najbardziej szczegółowe wzorce muszą być wyżej (np. „bott. 0,33 LT"
 * przed „bott.").
 */
const FRAGMENTS: [string, L6][] = [
  // sposób podania (wina)
  [
    "bicchiere / bottiglia 0,75 lt",
    t(
      "bicchiere / bottiglia 0,75 lt",
      "kieliszek / butelka 0,75 l",
      "glass / bottle 0.75 L",
      "copa / botella 0,75 L",
      "verre / bouteille 0,75 L",
      "Glas / Flasche 0,75 L"
    ),
  ],
  [
    "bicchiere / ¼ lt",
    t(
      "bicchiere / ¼ lt",
      "kieliszek / ¼ l",
      "glass / ¼ L",
      "copa / ¼ L",
      "verre / ¼ L",
      "Glas / ¼ L"
    ),
  ],
  [
    "bottiglia 0,75 lt",
    t("bottiglia 0,75 lt", "butelka 0,75 l", "bottle 0.75 L", "botella 0,75 L", "bouteille 0,75 L", "Flasche 0,75 L"),
  ],

  // pojemności
  ["bott. 0,33 LT", t("bott. 0,33 LT", "but. 0,33 l", "bottle 0.33 L", "bot. 0,33 L", "bout. 0,33 L", "Fl. 0,33 L")],
  ["bott. 0,5 LT", t("bott. 0,5 LT", "but. 0,5 l", "bottle 0.5 L", "bot. 0,5 L", "bout. 0,5 L", "Fl. 0,5 L")],
  ["lattina 0,33 LT", t("lattina 0,33 LT", "puszka 0,33 l", "can 0.33 L", "lata 0,33 L", "canette 0,33 L", "Dose 0,33 L")],

  // piwo z nalewaka: dwie pojemności w jednym dopisku
  [
    "0,20 LT / 0,40 LT",
    t("0,20 LT / 0,40 LT", "0,20 l / 0,40 l", "0.20 L / 0.40 L", "0,20 L / 0,40 L", "0,20 L / 0,40 L", "0,20 L / 0,40 L"),
  ],

  // gramatura
  ["gr. 500", t("gr. 500", "500 g", "500 g", "500 g", "500 g", "500 g")],

  // rodzaje / kawałki mięsa (nazwy własne zostają, dopisujemy wyjaśnienie)
  [
    "scottona",
    t("scottona", "wołowina scottona", "scottona beef", "ternera scottona", "bœuf scottona", "Scottona-Rind"),
  ],
  [
    "parasangue",
    t("parasangue", "przepona wołowa", "hanger steak", "entraña", "onglet", "Kronfleisch"),
  ],
  [
    "fettine scelte",
    t("fettine scelte", "wyborowe plastry", "select slices", "filetes selectos", "tranches sélectionnées", "ausgewählte Scheiben"),
  ],

  // zawartość alkoholu w piwach rzemieślniczych
  ["% vol", t("% vol", "% alk.", "% vol", "% vol", "% vol", "% vol")],

  // pochodzenie / dopiski wspólne
  ["dalla Sardegna", t("dalla Sardegna", "z Sardynii", "from Sardinia", "de Cerdeña", "de Sardaigne", "aus Sardinien")],
];

/** Dopisek pozycji w języku strony (brak w słownikach = tekst bez zmian). */
export const noteText = (note: string | undefined, locale: Locale): string => {
  if (!note) return "";
  const exact = NOTES[note]?.[locale];
  if (exact) return exact;

  let out = note;
  for (const [needle, tr] of FRAGMENTS) {
    if (out.includes(needle)) out = out.split(needle).join(tr[locale]);
  }
  return out;
};
