import type { Locale } from "@/i18n/config";

// ============================================================
// Alergeny UE (Reg. 1169/2011) — numeracja 1–14 jak na karcie:
//  1 glutine · 2 crostacei · 3 uova · 4 pesce · 5 arachidi ·
//  6 soia · 7 latte · 8 frutta a guscio · 9 sedano · 10 senape ·
// 11 sesamo · 12 solfiti · 13 lupini · 14 molluschi
//
// DODATKOWO karta 2026 ma znacznik „(*)" = produkt mrożony /
// głęboko mrożony u źródła. Trzymamy go w tej samej tablicy jako
// numer 0 (kolumna menu_items.allergens to smallint[] — zero
// zmian w schemacie bazy), a renderujemy jako gwiazdkę i ZAWSZE
// na końcu listy.
//
// Numery przy pozycji liczymy AUTOMATYCZNIE z tokenów składników
// (src/lib/ingredients.ts) + kategorii (ciasto = glutine) + nazwy.
// Kolumna menu_items.allergens (gdy ustawiona w adminie) NADPISUJE
// wartość automatyczną.
// ============================================================

/** Znacznik „(*)" z karty — produkt mrożony u źródła (nie jest alergenem UE). */
export const FROZEN = 0;

type L6 = Record<Locale, string>;
const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({
  it,
  pl,
  en,
  es,
  fr,
  de,
});

/** Nazwy alergenów 1–14 (+ 0 = znacznik mrożonki) w 6 językach strony. */
export const ALLERGEN_NAMES: Record<number, L6> = {
  [FROZEN]: t(
    "Alimenti congelati / surgelati all'origine",
    "Produkty mrożone / głęboko mrożone u źródła",
    "Food frozen / deep-frozen at source",
    "Alimentos congelados / ultracongelados en origen",
    "Aliments congelés / surgelés à l'origine",
    "Am Ursprung gefrorene / tiefgefrorene Lebensmittel"
  ),
  1: t("Glutine", "Gluten", "Gluten", "Gluten", "Gluten", "Gluten"),
  2: t("Crostacei", "Skorupiaki", "Crustaceans", "Crustáceos", "Crustacés", "Krebstiere"),
  3: t("Uova", "Jaja", "Eggs", "Huevos", "Œufs", "Eier"),
  4: t("Pesce", "Ryby", "Fish", "Pescado", "Poisson", "Fisch"),
  5: t("Arachidi", "Orzeszki ziemne", "Peanuts", "Cacahuetes", "Arachides", "Erdnüsse"),
  6: t("Soia", "Soja", "Soya", "Soja", "Soja", "Soja"),
  7: t("Latte", "Mleko", "Milk", "Leche", "Lait", "Milch"),
  8: t("Frutta a guscio", "Orzechy", "Tree nuts", "Frutos de cáscara", "Fruits à coque", "Schalenfrüchte"),
  9: t("Sedano", "Seler", "Celery", "Apio", "Céleri", "Sellerie"),
  10: t("Senape", "Gorczyca", "Mustard", "Mostaza", "Moutarde", "Senf"),
  11: t("Sesamo", "Sezam", "Sesame", "Sésamo", "Sésame", "Sesam"),
  12: t("Solfiti", "Siarczyny", "Sulphites", "Sulfitos", "Sulfites", "Sulfite"),
  13: t("Lupini", "Łubin", "Lupin", "Altramuces", "Lupin", "Lupinen"),
  14: t("Molluschi", "Mięczaki", "Molluscs", "Moluscos", "Mollusques", "Weichtiere"),
};

/** Teksty UI sekcji alergenów (6 języków). */
export const ALLERGEN_UI: Record<
  Locale,
  { title: string; legend: string; none: string }
> = {
  it: {
    title: "Allergeni",
    legend: "Numeri secondo il Reg. UE 1169/2011. In caso di allergie avvisa sempre il personale.",
    none: "Nessun allergene dichiarato",
  },
  pl: {
    title: "Alergeny",
    legend: "Numeracja wg Rozp. UE 1169/2011. W razie alergii zawsze poinformuj obsługę.",
    none: "Brak zadeklarowanych alergenów",
  },
  en: {
    title: "Allergens",
    legend: "Numbers per EU Reg. 1169/2011. If you have allergies, always tell our staff.",
    none: "No declared allergens",
  },
  es: {
    title: "Alérgenos",
    legend: "Números según el Reg. UE 1169/2011. Si tienes alergias, avisa siempre al personal.",
    none: "Sin alérgenos declarados",
  },
  fr: {
    title: "Allergènes",
    legend: "Numéros selon le règl. UE 1169/2011. En cas d'allergie, prévenez toujours le personnel.",
    none: "Aucun allergène déclaré",
  },
  de: {
    title: "Allergene",
    legend: "Nummern gemäß EU-VO 1169/2011. Bei Allergien bitte immer das Personal informieren.",
    none: "Keine deklarierten Allergene",
  },
};

/** Token składnika → alergeny. Tokeny bez wpisu = brak alergenów. */
const TOKEN_ALLERGENS: Record<string, number[]> = {
  // nabiał → 7 (latte)
  mozzarella: [7],
  "mozzarella-bufala": [7],
  peretta: [7],
  zola: [7],
  edamer: [7],
  grana: [7],
  brie: [7],
  ricotta: [7],
  stracciatella: [7],
  cheddar: [7],
  panna: [7],
  "crema-cacio-pepe": [7],

  // ryby → 4 (pesce)
  acciughe: [4],
  tonno: [4],
  salmone: [4],
  bottarga: [4],

  // jaja → 3 (uova)
  uovo: [3],

  // panierka / ciasto → 1 (glutine); kotlet panierowany także jajko
  "cotoletta-pollo": [1, 3],
  "mix-verdurine": [1],

  // würstel przemysłowy — zwykle zawiera mleko
  wurstel: [7],

  // --- karta 2026 ---
  burrata: [7],
  pecorino: [7],
  parmigiano: [7],
  mascarpone: [7],
  gorgonzola: [7],
  "mozzarella-fior-di-latte": [7],
  "crema-pecorino": [7],
  "salumi-formaggi-sardi": [7],
  gamberi: [2],
  "insalata-mare": [2, 4, 9, 14],
  "insalata-polpo": [14],
  "calamari-fritti": [1, 14],
  noci: [8],
  nutella: [6, 7, 8],
  "uovo-sodo": [3],
  "al-ragu-artigianale": [1, 3, 7],
  // panierowane / w cieście naleśnikowym → gluten
  "melanzane-fritte": [1],
  "letto-melanzane-fritte": [1],
};

/** Kategorie „na cieście" — pozycja dostaje 1 (glutine) z automatu. */
const DOUGH_CATEGORIES = new Set([
  // karta 2026
  "pizze-classiche",
  "pizze-bianche",
  "pizze-speciali",
  "calzoni",
  "focacce",
  // identyfikatory ze starszej karty (gdyby zostały w bazie)
  "classiche",
  "bianche",
  "speciali",
  "focacce-classic",
  "focacce-special",
]);

/** Czy tytuł/id kategorii wskazuje na wypiek z ciasta. */
function isDoughCategory(categoryId?: string, categoryTitle?: string): boolean {
  if (categoryId && DOUGH_CATEGORIES.has(categoryId)) return true;
  const hay = `${categoryId ?? ""} ${categoryTitle ?? ""}`.toLowerCase();
  return /pizz|calzon|focacc|panin|piadin|schiacc/.test(hay);
}

/** Reguły po nazwie pozycji (dla dań bez tokenów składników). */
function nameAllergens(name: string): number[] {
  const n = name.toLowerCase();
  const out: number[] = [];
  if (n.includes("nutella")) out.push(7, 8); // crema alle nocciole
  if (n.includes("seadas") || n.includes("sebadas")) out.push(1, 7); // pasta + formaggio
  if (n.includes("cotoletta")) out.push(1, 3); // impanata
  if (n.includes("pizza") || n.includes("calzone") || n.includes("focaccia")) out.push(1);
  return out;
}

export type AllergenSource = {
  name: string;
  ing?: string[] | null;
  categoryId?: string;
  categoryTitle?: string;
};

/** Kolejność jak na karcie: numery rosnąco, gwiazdka „(*)" na samym końcu. */
const byCardOrder = (a: number, b: number) =>
  a === FROZEN ? 1 : b === FROZEN ? -1 : a - b;

/** Porządkuje listę znaczników tak, jak są zapisane na karcie. */
export const sortAllergens = (nums: number[]): number[] => [...nums].sort(byCardOrder);

/** Wylicza alergeny pozycji ze składników + kategorii + nazwy (posortowane). */
export function computeAllergens(src: AllergenSource): number[] {
  const set = new Set<number>();
  if (isDoughCategory(src.categoryId, src.categoryTitle)) set.add(1);
  for (const n of nameAllergens(src.name)) set.add(n);
  for (const tk of src.ing ?? []) for (const n of TOKEN_ALLERGENS[tk] ?? []) set.add(n);
  return Array.from(set).sort(byCardOrder);
}

/**
 * Alergeny do WYŚWIETLENIA: ręczne nadpisanie z bazy (jeśli ustawione),
 * inaczej wartość automatyczna.
 */
export function effectiveAllergens(
  stored: number[] | null | undefined,
  src: AllergenSource
): number[] {
  if (stored && stored.length > 0) return [...stored].sort(byCardOrder);
  return computeAllergens(src);
}

/** Etykieta pojedynczego znacznika: „7" albo „*" dla mrożonki. */
export const allergenLabel = (n: number): string => (n === FROZEN ? "*" : String(n));

/** „1 · 7 · 12 · *" — format numerów do karty. */
export function formatAllergens(nums: number[]): string {
  return nums.map(allergenLabel).join(" · ");
}
