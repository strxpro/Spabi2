/**
 * Karta zapasowa: kopia menu z bazy z 23.12.2026. Strona używa jej tylko wtedy,
 * gdy baza nie odpowiada. Prawdziwe menu zmieniasz w /admin → Menu albo przez bota.
 *
 * `ing` to tokeny z ingredients.ts (tłumaczą się na 6 języków), `allergens` to numery
 * 1–14 (UE 1169/2011), a 0 oznacza produkt mrożony u źródła, czyli „(*)" z karty.
 */

export interface MenuItem {
  id?: number;
  /** „nowość" albo „okazja", ustawiane w panelu */
  tag?: "new" | "offer";
  oldPrice?: string;
  name: string;
  /** tokeny składników → opis w aktywnym języku (ingredientsText) */
  ing?: string[];
  price?: string; // np. "9,00" albo "5,00 / 30,00" (kieliszek / butelka)
  note?: string; // np. "gr. 500"
  slug?: string; // tylko pozycje z lajkami (pizze)
  /** ręczne nadpisanie znaczników (1–14 + 0 = mrożone) z panelu admina */
  allergens?: number[];
  /** zdjęcie dania ustawione z panelu / bota Telegram (bucket „media") */
  photo?: string;
}

export interface MenuCategory {
  id: string;
  title: string;
  kicker?: string;
  items: MenuItem[];
  footnote?: string;
}

export const MENU: MenuCategory[] = [
  {
    id: "antipasti-terra",
    title: "Antipasti di Terra",
    kicker: "Antipasti e non…",
    items: [
      { name: "Taglierino Spabi", note: "per due persone", price: "20,00", ing: ["salumi-formaggi-sardi", "olive"], allergens: [7] },
    ],
    footnote: "Serviti con pane della casa (1)",
  },
  {
    id: "antipasti-mare",
    title: "Antipasti dal Mare",
    kicker: "Antipasti e non…",
    items: [
      { name: "Calamari Fritti", price: "15,00" },
      { name: "Insalata di Mare", price: "15,00", ing: ["servito-olio-aglio-prezzemolo"] },
      { name: "Insalata di Polpo al Limone", price: "15,00", ing: ["servito-olio-aglio-prezzemolo"], allergens: [14] },
    ],
    footnote: "Serviti con pane della casa (1)",
  },
  {
    id: "sfiziosita-fritte",
    title: "Sfiziosità Fritte",
    kicker: "Da condividere",
    items: [
      { name: "Fiori di Zucca in Pastella", price: "5,00", allergens: [1, 0] },
      { name: "Mix di Verdurine in Pastella", price: "5,00", allergens: [1, 0] },
      { name: "Mozzarelline", price: "5,00", allergens: [1, 3, 7, 0] },
      { name: "Nuggets di Pollo", price: "5,00", allergens: [1, 3, 0] },
      { name: "Olive all'Ascolana", price: "5,00", ing: ["olive-ripiene-carne"] },
      { name: "Patatine", price: "5,00", allergens: [0] },
      { name: "Pollo Mex", price: "5,00", allergens: [1, 3, 0] },
      { name: "Supplì di Riso Mignon", note: "cad.", price: "1,50", ing: ["suppli-pomodoro-mozzarella"], allergens: [1, 3, 7, 0] },
    ],
  },
  {
    id: "pizze-speciali",
    title: "Pizze Speciali e Novità",
    kicker: "Le nostre pizze",
    items: [
      { name: "Amatriciana 2.0", price: "15,00", ing: ["burrata", "doppio-pomodoro", "pancetta", "pecorino", "pepe", "basilico"], allergens: [1, 7] },
      { name: "Caccia Grossa", price: "16,00", ing: ["pomodoro", "mozzarella", "mozzarella-bufala", "prosciutto-cinghiale"], allergens: [1, 7] },
      { name: "Capitan Ventosa", price: "15,00", ing: ["mozzarella", "insalata-polpo", "pomodorini", "olio-evo-aglio-prezzemolo"], allergens: [1, 7, 14] },
      { name: "Chilivani", price: "15,00", ing: ["pomodoro", "mozzarella", "straccetti-cavallo", "rucola", "grana", "olio-evo-aglio-prezzemolo"], allergens: [1, 7] },
      { name: "Facocero", price: "16,00", ing: ["pomodoro", "mozzarella", "stracciatella", "prosciutto-cinghiale", "pomodorini"], allergens: [1, 7] },
      { name: "Forrest Gump", price: "16,00", ing: ["doppio-pomodoro", "stracciatella", "gamberi", "zucchine", "olio-evo"], allergens: [1, 2, 7, 0] },
      { name: "Luna Nera", price: "15,00", ing: ["burrata", "pate-olive", "nduja", "pomodorini"], allergens: [1, 7] },
      { name: "Mezzaluna", price: "15,00", ing: ["burrata", "prosciutto-crudo", "pomodorini", "rucola", "olio-evo"], allergens: [1, 7] },
      { name: "Parmigiana", price: "13,00", ing: ["doppio-pomodoro", "mozzarella", "melanzane-fritte", "parmigiano", "basilico"], allergens: [1, 7] },
      { name: "Pescatora", price: "15,00", ing: ["pomodoro", "insalata-mare", "olio-evo-aglio-prezzemolo"], allergens: [1, 2, 4, 9, 14] },
      { name: "Pippo", price: "13,00", ing: ["pomodoro", "mozzarella", "salsiccia", "melanzane-fritte", "patatine-fritte"], allergens: [1, 7, 0] },
      { name: "Sky", price: "14,00", ing: ["mozzarella", "pate-olive", "pancetta", "patate-al-forno", "pomodorini-in-cottura"], allergens: [1, 7] },
      { name: "Squid Game", price: "15,00", ing: ["pomodoro", "mozzarella", "calamari-fritti"], allergens: [1, 7, 14, 0] },
      { name: "Stracca", price: "14,00", ing: ["pomodoro", "mozzarella", "stracciatella", "prosciutto-crudo", "pomodorini"], allergens: [1, 7] },
      { name: "Super Diavola", price: "13,00", ing: ["pomodoro", "mozzarella", "salsiccia-piccante", "nduja", "pomodorini", "olio-piccante"], allergens: [1, 7] },
    ],
  },
  {
    id: "pizze-bianche",
    title: "Pizze Bianche",
    kicker: "Le nostre pizze",
    items: [
      { name: "Amalfi", price: "14,00", ing: ["mozzarella", "mozzarella-bufala", "friarielli", "pomodorini"], allergens: [1, 7] },
      { name: "Cecò", price: "16,00", ing: ["mozzarella", "stracciatella", "salmone", "zucchine", "pomodorini", "rucola"], allergens: [1, 4, 7, 0] },
      { name: "Italia", price: "14,00", ing: ["mozzarella", "mozzarella-bufala", "pomodorini", "rucola"], allergens: [1, 7] },
      { name: "Monzon", price: "13,00", ing: ["mozzarella", "brie", "prosciutto-cotto", "fiori-zucca"], allergens: [1, 7] },
      { name: "Muzzaro", price: "13,00", ing: ["mozzarella", "carciofi", "bottarga"], allergens: [1, 4, 7] },
      { name: "Norvegia", price: "13,00", ing: ["mozzarella", "panna", "salmone"], allergens: [1, 4, 7, 0] },
      { name: "Ninni", price: "14,00", ing: ["mozzarella", "gorgonzola", "pancetta", "zucchine", "noci"], allergens: [1, 7, 8] },
      { name: "Scomposta", price: "15,00", ing: ["mozzarella", "ricotta", "fiori-zucca", "bottarga"], allergens: [1, 4, 7] },
      { name: "Terra Mia", price: "12,00", ing: ["mozzarella", "salsiccia-fresca", "friarielli"], allergens: [1, 7] },
      { name: "Zio Paul", price: "14,00", ing: ["mozzarella", "ricotta", "acciughe", "olive", "pomodorini"], allergens: [1, 4, 7] },
      { name: "Zuccotta", price: "12,00", ing: ["mozzarella", "acciughe", "fiori-zucca"], allergens: [1, 4, 7] },
      { name: "4 Formaggi", price: "12,00", ing: ["mozzarella", "zola", "edamer", "grana"], allergens: [1, 7] },
    ],
  },
  {
    id: "calzoni",
    title: "Calzoni",
    kicker: "Ripieni al forno",
    items: [
      { name: "Bruciaculo", price: "13,00", ing: ["pomodoro", "mozzarella", "salsiccia-piccante", "nduja", "pomodorini", "olio-piccante"], allergens: [1, 7] },
      { name: "Classico", price: "10,00", ing: ["pomodoro", "mozzarella", "prosciutto-cotto", "funghi"], allergens: [1, 7] },
      { name: "Sfilatino", price: "15,00", ing: ["mozzarella", "straccetti-cavallo", "pecorino", "pomodorini", "emulsione-aglio-prezzemolo"], allergens: [1, 7] },
      { name: "Rico", note: "Mozzarella, Ricotta, Friarielli, prosciutto cotto", price: "12,00" },
    ],
  },
  {
    id: "pizze-classiche",
    title: "Pizze Classiche",
    kicker: "Le nostre pizze",
    items: [
      { name: "Bismarck", price: "10,00", ing: ["pomodoro", "mozzarella", "prosciutto-cotto", "uovo"], allergens: [1, 3, 7] },
      { name: "Bufalina", price: "10,00", ing: ["pomodoro", "mozzarella-bufala", "basilico", "olio-evo"], allergens: [1, 7] },
      { name: "Canadese", price: "11,00", ing: ["pomodoro", "mozzarella", "prosciutto-cotto", "funghi", "wurstel"], allergens: [1, 7] },
      { name: "Capricciosa", price: "14,00", ing: ["pomodoro", "mozzarella", "prosciutto-cotto", "salsiccia", "funghi", "carciofi", "olive", "acciughe"], allergens: [1, 4, 7] },
      { name: "Completa", price: "15,00", ing: ["pomodoro", "mozzarella", "sentimento-pizzaiolo"], allergens: [1, 7] },
      { name: "Diavola", price: "9,00", ing: ["pomodoro", "mozzarella", "salsiccia-piccante"], allergens: [1, 7] },
      { name: "Gormiti", price: "11,00", ing: ["pomodoro", "mozzarella", "wurstel", "patatine-fritte"], allergens: [1, 7, 0] },
      { name: "Isolana", price: "11,00", ing: ["pomodoro", "mozzarella", "salsiccia", "pecorino"], allergens: [1, 7] },
      { name: "Lucidone", price: "12,00", ing: ["pomodoro", "mozzarella", "pomodorini", "rucola", "grana"], allergens: [1, 7] },
      { name: "Margherita", price: "8,00", ing: ["pomodoro", "mozzarella", "basilico"], allergens: [1, 7] },
      { name: "Marinara", price: "7,00", ing: ["doppio-pomodoro", "pomodorini", "olio-evo-aglio", "origano"], allergens: [1] },
      { name: "Napoli", price: "10,00", ing: ["pomodoro", "mozzarella", "capperi", "acciughe"], allergens: [1, 4, 7] },
      { name: "Parigi", price: "12,00", ing: ["pomodoro", "mozzarella", "prosciutto-crudo", "panna"], allergens: [1, 7] },
      { name: "Patatosa", price: "10,00", ing: ["pomodoro", "mozzarella", "patatine-fritte"], allergens: [1, 7, 0] },
      { name: "Regina", price: "10,00", ing: ["pomodoro", "mozzarella", "prosciutto-cotto", "funghi"], allergens: [1, 7] },
      { name: "Sarda", price: "10,00", ing: ["pomodoro", "mozzarella", "salsiccia", "olive"], allergens: [1, 7] },
      { name: "Schiacciatina", price: "5,00", ing: ["sale", "olio-evo", "origano"], allergens: [1] },
      { name: "Toncip", price: "12,00", ing: ["pomodoro", "mozzarella", "tonno", "cipolla"], allergens: [1, 4, 7] },
      { name: "Vegetariana", price: "12,00", ing: ["pomodoro", "mozzarella", "zucchine", "melanzane", "peperoni"], allergens: [1, 7] },
      { name: "4 Stagioni", price: "12,00", ing: ["pomodoro", "mozzarella", "prosciutto-cotto", "funghi", "carciofi", "olive"], allergens: [1, 7] },
    ],
  },
  {
    id: "aggiunte",
    title: "Aggiunte",
    kicker: "Personalizza la pizza",
    items: [
      { name: "Doppia Mozzarella", price: "1,50", allergens: [7] },
      { name: "Mozz. di Bufala · Burrata · Stracciatella", price: "4,00", allergens: [7] },
      { name: "Ricotta · Mozzarella Senza Lattosio", price: "2,00", allergens: [7] },
      { name: "Altri Ingredienti", price: "1,00 – 6,00" },
    ],
  },
  {
    id: "sostituzioni",
    title: "Sostituzioni",
    kicker: "Su richiesta",
    items: [
      { name: "Mozzarella Senza Lattosio", note: "rispetto a quella STD", price: "1,00", allergens: [7] },
      { name: "Pizza Senza Glutine", price: "2,00" },
    ],
  },
  {
    id: "focacce",
    title: "Focacce 2.0",
    kicker: "Panini con impasto pizza",
    items: [
      { name: "Cavallo Tig", price: "12,00", ing: ["fettina-cavallo", "melanzane-fritte", "pecorino"], allergens: [1, 7] },
      { name: "Milano", price: "11,00", ing: ["cotoletta-pollo", "edamer", "iceberg", "pomodoro", "prosciutto-cotto"], allergens: [1, 3, 7, 0] },
      { name: "Nextburger", price: "12,00", ing: ["hamburger-manzo", "stracciatella", "rucola", "pomodorini"], allergens: [1, 7] },
      { name: "Octopus", price: "15,00", ing: ["insalata-polpo", "rucola", "pomodorini"], allergens: [1, 14] },
      { name: "Horse Power", price: "12,00" },
      { name: "Pig", price: "11,00", ing: ["salsiccione", "crema-pecorino", "iceberg", "pomodoro"], allergens: [1, 7] },
      { name: "Tris", price: "11,00", ing: ["fettina-cavallo", "funghi", "brie"], allergens: [1, 7] },
      { name: "Smashburger", price: "14,00", ing: ["hamburger-manzo", "pomodoro", "iceberg", "edamer", "pancetta", "patatine-fritte"], allergens: [1] },
    ],
    footnote: "Il polpo e le carni (ad esclusione della cotoletta) vengono conditi con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». Salse a piacere: ketchup · maionese · senape · bbq · rosa · tabasco (le salse possono contenere 3 · 9 · 10 · 12).",
  },
  {
    id: "insalatone",
    title: "Insalatone",
    kicker: "Fresca & abbondante",
    items: [
      { name: "Ricca", price: "12,00", ing: ["pomodoro", "iceberg", "carote", "mais", "olive", "tonno", "mozzarella", "uovo-sodo"], allergens: [3, 4, 7] },
    ],
    footnote: "I piatti sono accompagnati dal pane della casa (1)",
  },
  {
    id: "primi",
    title: "Primi Piatti",
    kicker: "Dalla cucina",
    items: [
      { name: "Lasagna al Sugo Artigianale", price: "13,00", ing: ["con-ragu-carne"], allergens: [1, 3, 7] },
    ],
    footnote: "I piatti sono accompagnati dal pane della casa (1)",
  },
  {
    id: "carni-fritte",
    title: "Le Carni · Fritte",
    kicker: "Le carni",
    items: [
      { name: "Cotoletta di Pollo", note: "home made", price: "10,00", allergens: [1, 3, 0] },
      { name: "Cotoletta di Cavallo", price: "11,00" },
    ],
  },
  {
    id: "carni-classiche",
    title: "Le Carni · Classiche",
    kicker: "Le carni",
    items: [
      { name: "FETTINA DI CAVALLO", note: "fettine scelte", price: "10,00" },
      { name: "Hamburger di Manzo Locale", price: "10,00" },
      { name: "Petto di Pollo alla Griglia", price: "10,00", allergens: [0] },
      { name: "Capocollo di Maiale", price: "10,00" },
      { name: "Salsiccia Sarda alla Griglia", price: "10,00" },
    ],
    footnote: "Le carni (ad esclusione della cotoletta) vengono servite con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». Si raccomanda di indicare il grado di cottura desiderato al momento dell'ordine.",
  },
  {
    id: "carni-speciali",
    title: "Le Carni · Speciali",
    kicker: "Le carni",
    items: [
      { name: "Diaframma di Cavallo", price: "13,00", ing: ["parasangue"] },
      { name: "Entrecote", price: "15,00" },
      { name: "Costata di Manzo (Scottona)", price: "20,00" },
    ],
    footnote: "Le carni (ad esclusione della cotoletta) vengono servite con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». Si raccomanda di indicare il grado di cottura desiderato al momento dell'ordine.",
  },
  {
    id: "contorni",
    title: "Contorni",
    kicker: "Da accompagnare",
    items: [
      { name: "Caprese", price: "8,00", ing: ["pomodoro", "mozzarella-fior-di-latte", "basilico"], allergens: [7] },
      { name: "Insalata Mista", price: "5,00", ing: ["iceberg", "pomodoro", "carote"] },
      { name: "Melanzane Fritte", price: "6,00", allergens: [1] },
      { name: "Patate al Forno", price: "6,00" },
      { name: "Patatine Fritte", price: "5,00", allergens: [0] },
      { name: "Pomodorini con Rucola e Grana", price: "7,00", allergens: [7] },
      { name: "Verdure Grigliate", price: "7,00", ing: ["zucchine", "melanzane", "peperoni"] },
    ],
    footnote: "Le verdure grigliate sono condite con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». I piatti sono accompagnati dal pane della casa (1).",
  },
  {
    id: "dessert",
    title: "Dessert della Casa",
    kicker: "Il finale",
    items: [
      { name: "Mascalzone", price: "10,00", ing: ["nutella", "mascarpone", "zucchero-velo"], allergens: [1, 6, 7, 8] },
      { name: "Bombette", price: "5,00" },
      { name: "Pizza alla Nutella", price: "9,00", ing: ["nutella", "zucchero-velo"], allergens: [1, 6, 7, 8] },
      { name: "Seadas Artigianale", price: "6,00", ing: ["miele-zucchero"], allergens: [1, 7] },
      { name: "Tiramisù", note: "home made", price: "6,00", ing: ["home-made"], allergens: [1, 3, 7] },
    ],
  },
  {
    id: "gelati",
    title: "Gelati e Semifreddi",
    kicker: "Freddo & dolce",
    items: [
      { name: "Cocco", price: "6,50", allergens: [7] },
      { name: "Coppetta Vetro", price: "6,00", ing: ["coppa-gusti"], allergens: [7] },
      { name: "Sorbetto al Limone", price: "4,00" },
      { name: "Sorbetto al Limone con Vodka", price: "5,00" },
      { name: "Tartufo Bianco", price: "6,00", allergens: [7, 8] },
      { name: "Tartufo Nero", price: "6,00", allergens: [7, 8] },
    ],
    footnote: "I gelati e i semifreddi possono contenere tracce di 1 · 3 · 5 · 6 · 8",
  },
  {
    id: "aperitivi",
    title: "Aperitivi",
    kicker: "Per iniziare",
    items: [
      { name: "Aperol Spritz", price: "6,00", allergens: [12] },
      { name: "Campari Soda", price: "4,00", allergens: [12] },
      { name: "Crodino", price: "3,50" },
    ],
  },
  {
    id: "bevande",
    title: "Bibite",
    kicker: "Da bere",
    items: [
      { name: "Acqua Naturale", note: "bott. 0,5 LT", price: "1,50" },
      { name: "Acqua Frizzante", note: "bott. 0,5 LT", price: "1,50" },
      { name: "Coca-Cola", note: "lattina 0,33 LT", price: "3,00" },
      { name: "Coca-Cola Zero", note: "lattina 0,33 LT", price: "3,00" },
      { name: "Fanta", note: "lattina 0,33 LT", price: "3,00" },
      { name: "Sprite", note: "lattina 0,33 LT", price: "3,00" },
      { name: "Tè Lipton al Limone", note: "lattina 0,33 LT", price: "3,00" },
      { name: "Tè Lipton alla Pesca", note: "lattina 0,33 LT", price: "3,00" },
    ],
  },
  {
    id: "birre",
    title: "Birre Classiche",
    kicker: "Alla spina e in bottiglia",
    items: [
      { name: "Spina Moretti", note: "0,20 LT / 0,40 LT", price: "3,00 / 6,00", allergens: [1, 12] },
      { name: "Ichnusa", note: "bott. 0,33 LT", price: "3,50", allergens: [1, 12] },
      { name: "Ichnusa Non Filtrata", note: "bott. 0,33 LT", price: "4,00", allergens: [1, 12] },
      { name: "Ichnusa al Limone", note: "bott. 0,33 LT", price: "4,00", allergens: [1, 12] },
      { name: "Heineken Imported", note: "bott. 0,33 LT", price: "4,00", allergens: [1, 12] },
    ],
    footnote: "Le birre contengono glutine (1) e solfiti (12).",
  },
  {
    id: "birre-artigianali",
    title: "Birre Artigianali",
    kicker: "Selezione del birrificio",
    items: [
      { name: "Bastola — Flea", note: "Imperial Red Ale · alc 6,9% vol · bott. 0,33 LT", price: "6,00", allergens: [1, 12] },
      { name: "Costanza — Flea", note: "Blonde Ale · alc 5,2% vol · bott. 0,33 LT", price: "6,00", allergens: [1, 12] },
      { name: "Ipazya — Nanumoru", note: "American IPA · alc 6,8% vol · bott. 0,33 LT", price: "6,50", allergens: [1, 12] },
    ],
    footnote: "Le birre contengono glutine (1) e solfiti (12).",
  },
  {
    id: "vini-casa",
    title: "Vini della Casa",
    kicker: "Argiolas",
    items: [
      { name: "Bianco", note: "Argiolas · alc 12% vol · bicchiere / ¼ lt", price: "2,50 / 3,50", allergens: [12] },
      { name: "Rosso", note: "Argiolas · alc 13,5% vol · bicchiere / ¼ lt", price: "2,50 / 3,50", allergens: [12] },
    ],
    footnote: "Vini e bollicine contengono solfiti (12).",
  },
  {
    id: "bollicine",
    title: "Bollicine",
    kicker: "Le bollicine",
    items: [
      { name: "Ca' Bertaldo", note: "Valdobbiadene Prosecco Superiore DOCG Extra Dry · alc 11,5% vol · bicchiere / bottiglia 0,75 lt", price: "5,00 / 30,00" },
      { name: "Centogemme", note: "Poderi Parpiniello · Torbato Brut DOC · alc 12,5% vol · bicchiere / bottiglia 0,75 lt", price: "4,00 / 22,00", allergens: [12] },
    ],
    footnote: "Vini e bollicine contengono solfiti (12).",
  },
  {
    id: "vini-bianchi",
    title: "Vini Bianchi",
    kicker: "Cantine di Sardegna",
    items: [
      { name: "Funtanaliras Oro", note: "C.S. Monti · Vermentino di Gallura DOCG · alc 12,5% vol · bicchiere / bottiglia 0,75 lt", price: "5,00 / 25,00", allergens: [12] },
      { name: "Karmis", note: "Cantina Contini · Isola dei Nuraghi IGT Vernaccia e Vermentino · alc 13% vol · bicchiere / bottiglia 0,75 lt", price: "5,00 / 25,00", allergens: [12] },
      { name: "Saxum", note: "Tenute La Burlona · Vermentino di Gallura DOCG · alc 12,5% vol · bicchiere / bottiglia 0,75 lt", price: "4,00 / 22,00", allergens: [12] },
    ],
    footnote: "Vini e bollicine contengono solfiti (12).",
  },
  {
    id: "vini-rossi",
    title: "Vini Rossi",
    kicker: "Cantine di Sardegna",
    items: [
      { name: "Buio", note: "Cantina Mesa · Carignano del Sulcis DOC · alc 14% vol · bicchiere / bottiglia 0,75 lt", price: "5,00 / 25,00", allergens: [12] },
      { name: "Fieli", note: "Vigneti Zanatta · Carignano Isola dei Nuraghi IGT · alc 13,5% vol · bicchiere / bottiglia 0,75 lt", price: "4,00 / 22,00", allergens: [12] },
      { name: "Salana", note: "Vigneti Zanatta · Cannonau di Sardegna DOC · alc 13,5% vol · bicchiere / bottiglia 0,75 lt", price: "4,00 / 22,00", allergens: [12] },
    ],
    footnote: "Vini e bollicine contengono solfiti (12).",
  },
  {
    id: "caffetteria",
    title: "Caffetteria",
    kicker: "Dopo il pasto",
    items: [
      { name: "Caffè Espresso / Macchiato", price: "1,50", allergens: [7] },
      { name: "Caffè Dek / Macchiato", price: "2,00", allergens: [7] },
      { name: "Caffè Americano", price: "2,00" },
      { name: "Caffè al Ginseng", price: "2,00", allergens: [7] },
      { name: "Caffè d'Orzo", price: "2,00", allergens: [1] },
      { name: "Caffè Corretto", price: "2,00" },
      { name: "Caffè Corretto con Grappa", price: "2,50" },
      { name: "Cappuccino", price: "2,00", allergens: [7] },
      { name: "Cappuccino Dek", price: "2,50", allergens: [7] },
      { name: "Tè · Tisana · Camomilla", price: "2,00" },
    ],
  },
  {
    id: "amari",
    title: "Amari e Digestivi",
    kicker: "Per chiudere",
    items: [
      { name: "Filu 'e Ferru", note: "dalla Sardegna", price: "4,00" },
      { name: "Limoncino", note: "dalla Sardegna", price: "4,00" },
      { name: "Mirto", note: "dalla Sardegna", price: "4,00" },
      { name: "Amaro del Capo", price: "4,00" },
      { name: "Averna", price: "4,00" },
      { name: "Brancamenta", price: "4,00" },
      { name: "Cynar", price: "4,00" },
      { name: "Grappa Barricata", price: "5,00" },
      { name: "Grappa Bianca", price: "4,50" },
      { name: "Liquirizia", price: "4,00" },
      { name: "Montenegro", price: "4,00" },
      { name: "Ramazzotti", price: "4,00" },
      { name: "Sambuca", price: "4,00" },
    ],
  },
];
