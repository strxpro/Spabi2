import type { Locale } from "@/i18n/config";

// ============================================================
// Słownik składników: token → tłumaczenie w 6 językach.
// Opisy pozycji menu składamy z tokenów (skalowalne, spójne).
// Kolejność pól: it, pl, en, es, fr, de.
// ============================================================

type L6 = Record<Locale, string>;
const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({
  it,
  pl,
  en,
  es,
  fr,
  de,
});

export const ING: Record<string, L6> = {
  // sery i nabiał
  mozzarella: t("mozzarella", "mozzarella", "mozzarella", "mozzarella", "mozzarella", "Mozzarella"),
  "mozzarella-bufala": t(
    "mozzarella di bufala D.O.P.",
    "mozzarella bawola D.O.P.",
    "buffalo mozzarella D.O.P.",
    "mozzarella de búfala D.O.P.",
    "mozzarella de bufflonne D.O.P.",
    "Büffelmozzarella D.O.P."
  ),
  peretta: t("peretta", "ser peretta", "peretta cheese", "queso peretta", "fromage peretta", "Peretta-Käse"),
  zola: t("zola", "gorgonzola", "gorgonzola", "gorgonzola", "gorgonzola", "Gorgonzola"),
  edamer: t("edamer", "ser edamski", "edam", "queso edam", "édam", "Edamer"),
  grana: t("grana", "grana padano", "grana padano", "grana padano", "grana padano", "Grana Padano"),
  brie: t("brie", "ser brie", "brie", "brie", "brie", "Brie"),
  ricotta: t("ricotta", "ricotta", "ricotta", "ricotta", "ricotta", "Ricotta"),
  stracciatella: t("stracciatella", "stracciatella", "stracciatella", "stracciatella", "stracciatella", "Stracciatella"),
  cheddar: t("cheddar", "cheddar", "cheddar", "cheddar", "cheddar", "Cheddar"),
  panna: t("panna", "śmietana", "cream", "nata", "crème", "Sahne"),
  "crema-cacio-pepe": t(
    "crema cacio e pepe",
    "krem cacio e pepe",
    "cacio e pepe cream",
    "crema cacio e pepe",
    "crème cacio e pepe",
    "Cacio-e-Pepe-Creme"
  ),

  // mięsa i wędliny
  "prosciutto-cotto": t("prosciutto cotto", "szynka gotowana", "cooked ham", "jamón cocido", "jambon blanc", "Kochschinken"),
  "prosciutto-crudo": t("prosciutto crudo", "szynka dojrzewająca", "cured ham", "jamón crudo", "jambon cru", "Rohschinken"),
  "prosciutto-cinghiale": t(
    "prosciutto di cinghiale",
    "szynka z dzika",
    "wild boar ham",
    "jamón de jabalí",
    "jambon de sanglier",
    "Wildschweinschinken"
  ),
  salsiccia: t("salsiccia", "kiełbasa", "sausage", "salchicha", "saucisse", "Wurst"),
  "salsiccia-piccante": t("salsiccia piccante", "pikantna kiełbasa", "spicy sausage", "salchicha picante", "saucisse piquante", "scharfe Wurst"),
  "salsiccia-fresca": t("salsiccia fresca", "świeża kiełbasa", "fresh sausage", "salchicha fresca", "saucisse fraîche", "frische Wurst"),
  wurstel: t("würstel", "parówki", "frankfurter", "salchicha würstel", "würstel", "Würstel"),
  pancetta: t("pancetta", "boczek", "pancetta", "panceta", "pancetta", "Pancetta"),
  bacon: t("bacon", "bekon", "bacon", "bacon", "bacon", "Bacon"),
  speck: t("speck", "speck", "speck", "speck", "speck", "Speck"),
  "straccetti-cavallo": t(
    "straccetti di cavallo",
    "płatki koniny",
    "horse-meat strips",
    "tiras de caballo",
    "émincé de cheval",
    "Pferdefleischstreifen"
  ),
  "hamburger-manzo": t("hamburger di manzo", "burger wołowy", "beef burger", "hamburguesa de ternera", "burger de bœuf", "Rinderburger"),
  "hamburger-salsiccia": t("hamburger di salsiccia", "burger z kiełbasy", "sausage burger", "hamburguesa de salchicha", "burger de saucisse", "Wurstburger"),
  "cotoletta-pollo": t("cotoletta di pollo", "kotlet z kurczaka", "chicken cutlet", "escalope de pollo", "escalope de poulet", "Hähnchenschnitzel"),
  "hamburger-cinghiale": t("hamburger di cinghiale", "burger z dzika", "wild boar burger", "hamburguesa de jabalí", "burger de sanglier", "Wildschweinburger"),
  "hamburger-canguro": t("hamburger di canguro", "burger z kangura", "kangaroo burger", "hamburguesa de canguro", "burger de kangourou", "Känguru-Burger"),
  "hamburger-agnello": t("hamburger di agnello", "burger z jagnięciny", "lamb burger", "hamburguesa de cordero", "burger d'agneau", "Lammburger"),
  "hamburger-bisonte": t("hamburger di bisonte", "burger z bizona", "bison burger", "hamburguesa de bisonte", "burger de bison", "Bisonburger"),
  "hamburger-cervo": t("hamburger di cervo", "burger z jelenia", "venison burger", "hamburguesa de ciervo", "burger de cerf", "Hirschburger"),

  // ryby
  acciughe: t("acciughe", "anchois", "anchovies", "anchoas", "anchois", "Sardellen"),
  tonno: t("tonno", "tuńczyk", "tuna", "atún", "thon", "Thunfisch"),
  salmone: t("salmone", "łosoś", "salmon", "salmón", "saumon", "Lachs"),
  bottarga: t("bottarga", "bottarga", "bottarga", "botarga", "poutargue", "Bottarga"),

  // warzywa i zioła
  pomodoro: t("pomodoro", "pomidor", "tomato", "tomate", "tomate", "Tomate"),
  pomodorini: t("pomodorini", "pomidorki koktajlowe", "cherry tomatoes", "tomates cherry", "tomates cerises", "Kirschtomaten"),
  basilico: t("basilico", "bazylia", "basil", "albahaca", "basilic", "Basilikum"),
  funghi: t("funghi", "pieczarki", "mushrooms", "champiñones", "champignons", "Champignons"),
  porcini: t("porcini", "borowiki", "porcini", "boletus", "cèpes", "Steinpilze"),
  carciofi: t("carciofi", "karczochy", "artichokes", "alcachofas", "artichauts", "Artischocken"),
  olive: t("olive", "oliwki", "olives", "aceitunas", "olives", "Oliven"),
  aglio: t("aglio", "czosnek", "garlic", "ajo", "ail", "Knoblauch"),
  origano: t("origano", "oregano", "oregano", "orégano", "origan", "Oregano"),
  capperi: t("capperi", "kapary", "capers", "alcaparras", "câpres", "Kapern"),
  cipolla: t("cipolla", "cebula", "onion", "cebolla", "oignon", "Zwiebel"),
  "cipolla-caramellata": t(
    "cipolla caramellata",
    "cebula karmelizowana",
    "caramelised onion",
    "cebolla caramelizada",
    "oignon caramélisé",
    "karamellisierte Zwiebel"
  ),
  melanzane: t("melanzane", "bakłażan", "aubergine", "berenjena", "aubergine", "Aubergine"),
  zucchine: t("zucchine", "cukinia", "courgette", "calabacín", "courgette", "Zucchini"),
  peperoni: t("peperoni", "papryka", "peppers", "pimientos", "poivrons", "Paprika"),
  rucola: t("rucola", "rukola", "rocket", "rúcula", "roquette", "Rucola"),
  favette: t("favette", "bób", "broad beans", "habas", "fèves", "dicke Bohnen"),
  "fiori-zucca": t("fiori di zucca", "kwiaty cukinii", "courgette flowers", "flores de calabacín", "fleurs de courgette", "Zucchiniblüten"),
  mais: t("mais", "kukurydza", "corn", "maíz", "maïs", "Mais"),
  carote: t("carote", "marchew", "carrots", "zanahorias", "carottes", "Karotten"),
  iceberg: t("iceberg", "sałata lodowa", "iceberg lettuce", "lechuga iceberg", "laitue iceberg", "Eisbergsalat"),

  // inne
  uovo: t("uovo", "jajko", "egg", "huevo", "œuf", "Ei"),
  "patatine-fritte": t("patatine fritte", "frytki", "fries", "patatas fritas", "frites", "Pommes"),
  "olio-evo": t("olio E.V.O.", "oliwa extra vergine", "E.V.O. olive oil", "aceite AOVE", "huile d'olive vierge extra", "natives Olivenöl extra"),
  "olio-piccante": t("olio piccante", "pikantna oliwa", "chilli oil", "aceite picante", "huile pimentée", "scharfes Öl"),
  sale: t("sale", "sól", "salt", "sal", "sel", "Salz"),

  // frazy specjalne (nie-składnikowe opisy)
  "tutto-un-po": t(
    "e di tutto un po'…",
    "i wszystkiego po trochu…",
    "and a bit of everything…",
    "y un poco de todo…",
    "et un peu de tout…",
    "und von allem etwas…"
  ),
  "zucchero-miele": t("con zucchero o miele", "z cukrem lub miodem", "with sugar or honey", "con azúcar o miel", "au sucre ou au miel", "mit Zucker oder Honig"),
  "classiche-rustiche": t("classiche o rustiche", "klasyczne lub rustykalne", "classic or rustic", "clásicas o rústicas", "classiques ou rustiques", "klassisch oder rustikal"),
  "mix-verdurine": t(
    "mix di verdurine fritte",
    "mix smażonych warzywek",
    "mix of fried veggies",
    "mix de verduritas fritas",
    "mélange de petits légumes frits",
    "Mix aus frittiertem Gemüse"
  ),
  "a-scelta": t("a scelta", "do wyboru", "your choice", "a elegir", "au choix", "nach Wahl"),

  // ============================================================
  // KARTA 2026 (Menù Spabi Next — edizione 2026)
  // Tokeny dopisane przy przepisywaniu menu z karty drukowanej.
  // ============================================================

  // sery i nabiał
  burrata: t("burrata", "burrata", "burrata", "burrata", "burrata", "Burrata"),
  pecorino: t("pecorino", "ser pecorino", "pecorino cheese", "queso pecorino", "pecorino", "Pecorino"),
  parmigiano: t("parmigiano", "parmezan", "parmesan", "parmesano", "parmesan", "Parmesan"),
  mascarpone: t("mascarpone", "mascarpone", "mascarpone", "mascarpone", "mascarpone", "Mascarpone"),
  gorgonzola: t("gorgonzola", "gorgonzola", "gorgonzola", "gorgonzola", "gorgonzola", "Gorgonzola"),
  "mozzarella-fior-di-latte": t(
    "mozzarella fior di latte",
    "mozzarella fior di latte",
    "fior di latte mozzarella",
    "mozzarella fior di latte",
    "mozzarella fior di latte",
    "Fior-di-Latte-Mozzarella"
  ),
  "crema-pecorino": t(
    "crema di pecorino",
    "krem z pecorino",
    "pecorino cream",
    "crema de pecorino",
    "crème de pecorino",
    "Pecorino-Creme"
  ),

  // mięsa i wędliny
  "salumi-formaggi-sardi": t(
    "salumi e formaggi sardi",
    "sardyńskie wędliny i sery",
    "Sardinian cured meats & cheeses",
    "embutidos y quesos sardos",
    "charcuterie et fromages sardes",
    "sardische Wurst- und Käsespezialitäten"
  ),
  nduja: t("'nduja", "'nduja (pikantna)", "'nduja (spicy spread)", "'nduja (picante)", "'nduja (piquante)", "'Nduja (scharf)"),
  salsiccione: t("salsiccione", "gruba kiełbasa", "large sausage", "salchichón", "grosse saucisse", "große Wurst"),
  "fettina-cavallo": t(
    "fettina di cavallo",
    "plaster koniny",
    "horse-meat slice",
    "filete de caballo",
    "tranche de cheval",
    "Pferdefleischscheibe"
  ),
  "hamburger-fassona": t(
    "hamburger di fassona",
    "burger z wołowiny fassona",
    "fassona beef burger",
    "hamburguesa de fassona",
    "burger de fassona",
    "Fassona-Rinderburger"
  ),
  scottona: t("scottona", "wołowina scottona", "scottona beef", "ternera scottona", "bœuf scottona", "Scottona-Rind"),
  parasangue: t("parasangue", "przepona wołowa", "hanger steak", "entraña", "onglet", "Kronfleisch"),
  "sentimento-pizzaiolo": t(
    "sentimento del pizzaiolo",
    "z wyczucia pizzaiolo",
    "the pizzaiolo's choice",
    "al gusto del pizzero",
    "au gré du pizzaiolo",
    "nach Gefühl des Pizzaiolo"
  ),

  // ryby i owoce morza
  gamberi: t("gamberi", "krewetki", "prawns", "gambas", "crevettes", "Garnelen"),
  "insalata-mare": t(
    "insalata di mare",
    "sałatka z owoców morza",
    "seafood salad",
    "ensalada de marisco",
    "salade de fruits de mer",
    "Meeresfrüchtesalat"
  ),
  "insalata-polpo": t(
    "insalata di polpo",
    "sałatka z ośmiornicy",
    "octopus salad",
    "ensalada de pulpo",
    "salade de poulpe",
    "Oktopussalat"
  ),
  "calamari-fritti": t(
    "calamari fritti",
    "smażone kalmary",
    "fried calamari",
    "calamares fritos",
    "calamars frits",
    "frittierte Calamari"
  ),

  // warzywa
  friarielli: t(
    "friarielli",
    "friarielli (brokuł neapolitański)",
    "friarielli (Neapolitan broccoli)",
    "friarielli (grelos napolitanos)",
    "friarielli (brocolis napolitains)",
    "Friarielli (neapolitanischer Brokkoli)"
  ),
  "doppio-pomodoro": t("doppio pomodoro", "podwójny pomidor", "double tomato", "doble tomate", "double tomate", "doppelte Tomate"),
  "pomodorini-in-cottura": t(
    "pomodorini in cottura",
    "pomidorki pieczone",
    "cherry tomatoes baked in",
    "tomates cherry al horno",
    "tomates cerises cuites au four",
    "mitgebackene Kirschtomaten"
  ),
  "pomodorini-gialli-rossi": t(
    "pomodorini gialli e rossi",
    "żółte i czerwone pomidorki",
    "yellow & red cherry tomatoes",
    "tomates cherry amarillos y rojos",
    "tomates cerises jaunes et rouges",
    "gelbe & rote Kirschtomaten"
  ),
  "melanzane-fritte": t(
    "melanzane fritte",
    "smażony bakłażan",
    "fried aubergine",
    "berenjenas fritas",
    "aubergines frites",
    "frittierte Auberginen"
  ),
  "letto-melanzane-fritte": t(
    "su letto di melanzane fritte",
    "na smażonym bakłażanie",
    "on a bed of fried aubergine",
    "sobre lecho de berenjenas fritas",
    "sur un lit d'aubergines frites",
    "auf frittierten Auberginen"
  ),
  "patate-al-forno": t(
    "patate al forno",
    "pieczone ziemniaki",
    "roast potatoes",
    "patatas al horno",
    "pommes de terre au four",
    "Ofenkartoffeln"
  ),
  noci: t("noci", "orzechy włoskie", "walnuts", "nueces", "noix", "Walnüsse"),

  // przyprawy, emulsje, dodatki
  "olio-evo-aglio-prezzemolo": t(
    "olio E.V.O. emulsionato all'aglio e prezzemolo",
    "oliwa extra vergine z czosnkiem i pietruszką",
    "E.V.O. olive oil emulsified with garlic & parsley",
    "aceite AOVE emulsionado con ajo y perejil",
    "huile d'olive vierge extra à l'ail et au persil",
    "natives Olivenöl extra mit Knoblauch & Petersilie"
  ),
  "olio-evo-aglio": t(
    "olio E.V.O. emulsionato all'aglio",
    "oliwa extra vergine z czosnkiem",
    "E.V.O. olive oil emulsified with garlic",
    "aceite AOVE emulsionado con ajo",
    "huile d'olive vierge extra à l'ail",
    "natives Olivenöl extra mit Knoblauch"
  ),
  "olio-evo-basilico": t(
    "olio E.V.O. emulsionato al basilico",
    "oliwa extra vergine z bazylią",
    "E.V.O. olive oil emulsified with basil",
    "aceite AOVE emulsionado con albahaca",
    "huile d'olive vierge extra au basilic",
    "natives Olivenöl extra mit Basilikum"
  ),
  "emulsione-aglio-prezzemolo": t(
    "emulsione all'aglio e prezzemolo",
    "emulsja z czosnku i pietruszki",
    "garlic & parsley emulsion",
    "emulsión de ajo y perejil",
    "émulsion ail et persil",
    "Knoblauch-Petersilien-Emulsion"
  ),
  "servito-olio-aglio-prezzemolo": t(
    "servita con olio E.V.O. emulsionato all'aglio e prezzemolo a parte",
    "podawana z oliwą extra vergine z czosnkiem i pietruszką osobno",
    "served with garlic & parsley E.V.O. oil on the side",
    "servida con aceite AOVE al ajo y perejil aparte",
    "servie avec huile d'olive à l'ail et au persil à part",
    "serviert mit Knoblauch-Petersilien-Olivenöl separat"
  ),
  "pate-olive": t("paté di olive", "pasta z oliwek", "olive pâté", "paté de aceitunas", "tapenade d'olives", "Oliven-Paté"),
  "uovo-sodo": t("uovo sodo", "jajko na twardo", "boiled egg", "huevo duro", "œuf dur", "hartgekochtes Ei"),
  "al-ragu-artigianale": t(
    "al ragù (artigianale)",
    "z domowym ragù",
    "with homemade ragù",
    "al ragú (artesanal)",
    "au ragù (maison)",
    "mit hausgemachtem Ragù"
  ),
  "home-made": t("home made", "domowej roboty", "home made", "casero", "fait maison", "hausgemacht"),

  // desery
  nutella: t("nutella", "nutella", "nutella", "nutella", "nutella", "Nutella"),
  "zucchero-velo": t("zucchero a velo", "cukier puder", "icing sugar", "azúcar glas", "sucre glace", "Puderzucker"),
  "miele-zucchero": t(
    "al miele o allo zucchero",
    "z miodem lub cukrem",
    "with honey or sugar",
    "con miel o azúcar",
    "au miel ou au sucre",
    "mit Honig oder Zucker"
  ),
  "coppa-gusti": t(
    "panna e amarena · panna e caramello salato · panna e cioccolato",
    "śmietana i wiśnia amarena · śmietana i słony karmel · śmietana i czekolada",
    "cream & amarena cherry · cream & salted caramel · cream & chocolate",
    "nata y guinda amarena · nata y caramelo salado · nata y chocolate",
    "crème et griotte amarena · crème et caramel salé · crème et chocolat",
    "Sahne & Amarenakirsche · Sahne & gesalzenes Karamell · Sahne & Schokolade"
  ),
  "corretto-vodka": t(
    "anche corretto alla vodka",
    "także z wódką",
    "also laced with vodka",
    "también con vodka",
    "également arrosé à la vodka",
    "auch mit Wodka"
  ),

  // ============================================================
  // KARTA 2026 — uzupełnienie po cenniku (Menù Spabi Next 2026)
  // ============================================================

  pepe: t("pepe", "pieprz", "black pepper", "pimienta", "poivre", "Pfeffer"),
  "in-pastella": t("in pastella", "w cieście", "in batter", "en tempura", "en beignet", "im Teigmantel"),
  "mozzarelline-impanate": t(
    "bocconcini di mozzarella impanati",
    "panierowane kulki mozzarelli",
    "breaded mozzarella bites",
    "bolitas de mozzarella empanadas",
    "billes de mozzarella panées",
    "panierte Mozzarella-Bällchen"
  ),
  "olive-ripiene-carne": t(
    "olive ripiene di carne, impanate",
    "oliwki nadziewane mięsem, panierowane",
    "meat-stuffed olives, breaded",
    "aceitunas rellenas de carne, empanadas",
    "olives farcies à la viande, panées",
    "mit Fleisch gefüllte, panierte Oliven"
  ),
  "pollo-piccante-mex": t(
    "bocconcini di pollo piccanti alla messicana",
    "pikantne kawałki kurczaka po meksykańsku",
    "spicy Mexican-style chicken bites",
    "bocaditos de pollo picantes al estilo mexicano",
    "bouchées de poulet épicées à la mexicaine",
    "scharfe Hähnchenstücke auf mexikanische Art"
  ),
  "suppli-pomodoro-mozzarella": t(
    "crocchetta di riso con sugo e mozzarella",
    "krokiet ryżowy z sosem pomidorowym i mozzarellą",
    "rice croquette with tomato sauce & mozzarella",
    "croqueta de arroz con salsa de tomate y mozzarella",
    "croquette de riz à la sauce tomate et mozzarella",
    "Reiskrokette mit Tomatensauce & Mozzarella"
  ),
  "con-ragu-carne": t(
    "con ragù di carne",
    "z mięsnym ragù",
    "with meat ragù",
    "con ragú de carne",
    "au ragoût de viande",
    "mit Fleischragù"
  ),
};

/** Składa listę tokenów w opis w danym języku (z wielką literą na początku). */
export function ingredientsText(tokens: string[] | undefined, locale: Locale): string {
  if (!tokens || tokens.length === 0) return "";
  const parts = tokens.map((k) => ING[k]?.[locale] ?? ING[k]?.it ?? k);
  const s = parts.join(", ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
