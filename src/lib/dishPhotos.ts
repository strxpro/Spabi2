import type { MenuItem } from "./menuData";

/**
 * Zdjęcia poglądowe dań (public/img/dish), wygenerowane komputerowo ze składników z karty.
 * Własne zdjęcie dodane w panelu zawsze ma pierwszeństwo.
 * Dania, których wyglądu nie da się wyczytać z karty (Rico, Completa, Horse Power, Mascalzone, Bombette),
 * dostają pusty talerz: lepiej nic nie pokazać niż zmyślić.
 */
const DIR = "/img/dish/";
export const EMPTY_PLATE = "/img/tavola/plate.webp";

const FILES = new Set(
  ("amatriciana-2-0 caccia-grossa capitan-ventosa chilivani facocero forrest-gump luna-nera mezzaluna parmigiana pescatora pippo sky squid-game stracca super-diavola " +
    "amalfi ceco italia monzon muzzaro norvegia ninni scomposta terra-mia zio-paul zuccotta 4-formaggi bruciaculo classico sfilatino " +
    "bismarck bufalina canadese capricciosa diavola gormiti isolana lucidone margherita marinara napoli parigi patatosa regina sarda schiacciatina toncip vegetariana 4-stagioni " +
    "cavallo-tig milano nextburger octopus pig tris smashburger ricca lasagna-al-sugo-artigianale " +
    "taglierino-spabi calamari-fritti insalata-di-mare insalata-di-polpo-al-limone fiori-di-zucca-in-pastella mix-di-verdurine-in-pastella mozzarelline nuggets-di-pollo olive-all-ascolana patatine pollo-mex suppli-di-riso-mignon " +
    "cotoletta-di-pollo cotoletta-di-cavallo fettina-di-cavallo hamburger-di-manzo-locale petto-di-pollo-alla-griglia capocollo-di-maiale salsiccia-sarda-alla-griglia diaframma-di-cavallo entrecote costata-di-manzo " +
    "caprese insalata-mista melanzane-fritte patate-al-forno pomodorini-con-rucola-e-grana verdure-grigliate pizza-alla-nutella seadas-artigianale tiramisu cocco coppetta-vetro sorbetto-al-limone tartufo-bianco tartufo-nero " +
    "aperol-spritz campari-soda crodino acqua acqua-frizzante cola aranciata gassosa te-freddo birra birra-rossa vino-bianco vino-rosso bollicine caffe caffe-americano caffe-corretto cappuccino te " +
    "limoncino mirto grappa-bianca grappa-barricata sambuca amaro").split(" ")
);

/** Napoje pokazujemy w zwykłym szkle, bez marek i etykiet. */
const ALIAS: Record<string, string> = {
  "costata-di-manzo-scottona": "costata-di-manzo", "patatine-fritte": "patatine", "sorbetto-al-limone-con-vodka": "sorbetto-al-limone",
  "acqua-naturale": "acqua", "coca-cola": "cola", "coca-cola-zero": "cola", fanta: "aranciata", sprite: "gassosa",
  "te-lipton-al-limone": "te-freddo", "te-lipton-alla-pesca": "te-freddo", "bastola-flea": "birra-rossa",
  "caffe-corretto-con-grappa": "caffe-corretto", "cappuccino-dek": "cappuccino", "te-tisana-camomilla": "te", "filu-e-ferru": "grappa-bianca",
  bianco: "vino-bianco", rosso: "vino-rosso",
};
const BY_CAT: [RegExp, string][] = [
  [/^birre/, "birra"], [/^vini-bianchi/, "vino-bianco"], [/^vini-rossi/, "vino-rosso"], [/^bollicine/, "bollicine"], [/^caffetteria/, "caffe"], [/^amari/, "amaro"],
];

export const dishSlug = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type DishPhoto = { src: string; small: string; own: boolean };

export function dishPhoto(it: MenuItem, cat: string): DishPhoto | null {
  if (it.photo) return { src: it.photo, small: it.photo, own: true };
  if (/^(aggiunt|sostituz)/.test(cat)) return null;
  const s = dishSlug(it.name);
  const f = FILES.has(ALIAS[s] ?? s) ? (ALIAS[s] ?? s) : BY_CAT.find(([r]) => r.test(cat))?.[1];
  return f ? { src: `${DIR}${f}.webp`, small: `${DIR}${f}-s.webp`, own: false } : null;
}

/** Danie, które przedstawia całą grupę w menu. */
export const GROUP_PHOTO = { start: `${DIR}taglierino-spabi`, pizza: `${DIR}bufalina`, kitchen: `${DIR}nextburger`, sweet: `${DIR}tiramisu`, drink: `${DIR}aperol-spritz` } as const;
