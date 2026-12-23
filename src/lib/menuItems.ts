import { LOCALES, type Locale } from "@/i18n/config";

// ============================================================
// Nazwy pozycji menu — tłumaczymy WYŁĄCZNIE nazwy OPISOWE.
//
// Zostają bez zmian (celowo!):
//  • nazwy własne pizz i focacc (Diavola, Squid Game, Nextburger…),
//  • marki (Coca-Cola, Aperol Spritz, Averna, Heineken…),
//  • nazwy win, browarów i regionalnych specjałów (Karmis, Flea,
//    Seadas, Tiramisù, Picanha, Olive all'Ascolana, Mirto…).
//
// Klucz = dokładna nazwa włoska z karty. Opcjonalnie „<idKategorii>:<nazwa>”,
// gdy ta sama nazwa znaczy co innego w dwóch kategoriach.
//
// Nazwa zapisana w zamówieniu zostaje WŁOSKA (kuchnia czyta oryginał) —
// tłumaczenie działa tylko na ekranie gościa.
// Kolejność pól: it, pl, en, es, fr, de.
// ============================================================

type L6 = Record<Locale, string>;
const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({ it, pl, en, es, fr, de });

const ITEMS: Record<string, L6> = {
  // ─── Antipasti ───────────────────────────────────────────────
  "Tartare di Manzo": t(
    "Tartare di Manzo",
    "Tatar wołowy",
    "Beef Tartare",
    "Tartar de Ternera",
    "Tartare de Bœuf",
    "Rindertatar"
  ),
  "Calamari Fritti": t(
    "Calamari Fritti",
    "Smażone kalmary",
    "Fried Calamari",
    "Calamares Fritos",
    "Calamars Frits",
    "Frittierte Calamari"
  ),
  "Insalata di Mare": t(
    "Insalata di Mare",
    "Sałatka z owoców morza",
    "Seafood Salad",
    "Ensalada de Marisco",
    "Salade de Fruits de Mer",
    "Meeresfrüchtesalat"
  ),
  "Insalata di Polpo al Limone": t(
    "Insalata di Polpo al Limone",
    "Sałatka z ośmiornicy z cytryną",
    "Octopus Salad with Lemon",
    "Ensalada de Pulpo al Limón",
    "Salade de Poulpe au Citron",
    "Oktopussalat mit Zitrone"
  ),

  // ─── Sfiziosità fritte ───────────────────────────────────────
  "Fiori di Zucca in Pastella": t(
    "Fiori di Zucca in Pastella",
    "Kwiaty cukinii w cieście",
    "Battered Courgette Flowers",
    "Flores de Calabacín Rebozadas",
    "Fleurs de Courgette en Beignet",
    "Zucchiniblüten im Backteig"
  ),
  "Mix di Verdurine in Pastella": t(
    "Mix di Verdurine in Pastella",
    "Mix warzywek w cieście",
    "Battered Mixed Veggies",
    "Mix de Verduritas Rebozadas",
    "Mélange de Petits Légumes en Beignet",
    "Gemüsemix im Backteig"
  ),
  Mozzarelline: t(
    "Mozzarelline",
    "Smażone kulki mozzarelli",
    "Fried Mozzarella Bites",
    "Bolitas de Mozzarella Fritas",
    "Billes de Mozzarella Frites",
    "Frittierte Mozzarella-Bällchen"
  ),
  "Nuggets di Pollo": t(
    "Nuggets di Pollo",
    "Nuggetsy z kurczaka",
    "Chicken Nuggets",
    "Nuggets de Pollo",
    "Nuggets de Poulet",
    "Hähnchen-Nuggets"
  ),
  Patatine: t("Patatine", "Frytki", "Fries", "Patatas Fritas", "Frites", "Pommes frites"),
  "Supplì di Riso Mignon": t(
    "Supplì di Riso Mignon",
    "Mini supplì ryżowe",
    "Mini Rice Supplì",
    "Supplì de Arroz Mini",
    "Mini Supplì de Riz",
    "Mini-Reis-Supplì"
  ),

  // ─── Pizze (tylko nazwy opisowe — reszta to nazwy własne) ────
  "4 Formaggi": t("4 Formaggi", "4 Sery", "4 Cheeses", "4 Quesos", "4 Fromages", "4 Käse"),
  "4 Stagioni": t("4 Stagioni", "4 Pory Roku", "4 Seasons", "4 Estaciones", "4 Saisons", "4 Jahreszeiten"),
  Vegetariana: t("Vegetariana", "Wegetariańska", "Vegetarian", "Vegetariana", "Végétarienne", "Vegetarisch"),
  "calzoni:Classico": t("Classico", "Klasyczny", "Classic", "Clásico", "Classique", "Klassisch"),

  // ─── Aggiunte & sostituzioni ─────────────────────────────────
  "Doppia Mozzarella": t(
    "Doppia Mozzarella",
    "Podwójna mozzarella",
    "Double Mozzarella",
    "Doble Mozzarella",
    "Double Mozzarella",
    "Doppelter Mozzarella"
  ),
  "Mozz. di Bufala · Burrata · Stracciatella": t(
    "Mozz. di Bufala · Burrata · Stracciatella",
    "Mozzarella bawola · burrata · stracciatella",
    "Buffalo Mozzarella · Burrata · Stracciatella",
    "Mozzarella de Búfala · Burrata · Stracciatella",
    "Mozzarella de Bufflonne · Burrata · Stracciatella",
    "Büffelmozzarella · Burrata · Stracciatella"
  ),
  "Ricotta · Mozzarella Senza Lattosio": t(
    "Ricotta · Mozzarella Senza Lattosio",
    "Ricotta · mozzarella bez laktozy",
    "Ricotta · Lactose-Free Mozzarella",
    "Ricotta · Mozzarella sin Lactosa",
    "Ricotta · Mozzarella sans Lactose",
    "Ricotta · laktosefreier Mozzarella"
  ),
  "Altri Ingredienti": t(
    "Altri Ingredienti",
    "Pozostałe składniki",
    "Other Toppings",
    "Otros Ingredientes",
    "Autres Ingrédients",
    "Weitere Zutaten"
  ),
  "Mozzarella Senza Lattosio": t(
    "Mozzarella Senza Lattosio",
    "Mozzarella bez laktozy",
    "Lactose-Free Mozzarella",
    "Mozzarella sin Lactosa",
    "Mozzarella sans Lactose",
    "Laktosefreier Mozzarella"
  ),
  "Pizza Senza Glutine": t(
    "Pizza Senza Glutine",
    "Pizza bezglutenowa",
    "Gluten-Free Pizza",
    "Pizza sin Gluten",
    "Pizza sans Gluten",
    "Glutenfreie Pizza"
  ),

  // ─── Insalatone / primi / carni ──────────────────────────────
  Ricca: t("Ricca", "Bogata", "Loaded", "Rica", "Riche", "Reichhaltig"),
  "Lasagna al Sugo Artigianale": t(
    "Lasagna al Sugo Artigianale",
    "Lasagne w domowym sosie",
    "Lasagne with Homemade Sauce",
    "Lasaña con Salsa Casera",
    "Lasagnes à la Sauce Maison",
    "Lasagne mit hausgemachter Sauce"
  ),
  "Cotoletta di Pollo Impanata": t(
    "Cotoletta di Pollo Impanata",
    "Panierowany kotlet z kurczaka",
    "Breaded Chicken Cutlet",
    "Escalope de Pollo Empanada",
    "Escalope de Poulet Panée",
    "Paniertes Hähnchenschnitzel"
  ),
  Cavallo: t("Cavallo", "Konina", "Horse Meat", "Carne de Caballo", "Viande de Cheval", "Pferdefleisch"),
  "Hamburger di Fassona": t(
    "Hamburger di Fassona",
    "Burger z wołowiny Fassona",
    "Fassona Beef Burger",
    "Hamburguesa de Ternera Fassona",
    "Burger de Bœuf Fassona",
    "Fassona-Rinderburger"
  ),
  "Petto di Pollo alla Griglia": t(
    "Petto di Pollo alla Griglia",
    "Pierś z kurczaka z grilla",
    "Grilled Chicken Breast",
    "Pechuga de Pollo a la Parrilla",
    "Blanc de Poulet Grillé",
    "Gegrillte Hähnchenbrust"
  ),
  "Salsiccia alla Griglia": t(
    "Salsiccia alla Griglia",
    "Kiełbasa z grilla",
    "Grilled Sausage",
    "Salchicha a la Parrilla",
    "Saucisse Grillée",
    "Gegrillte Wurst"
  ),
  "Costata di Manzo": t(
    "Costata di Manzo",
    "Antrykot wołowy",
    "Beef Rib Steak",
    "Chuletón de Ternera",
    "Côte de Bœuf",
    "Rinder-Rippensteak"
  ),
  "Diaframma di Manzo": t(
    "Diaframma di Manzo",
    "Przepona wołowa",
    "Beef Skirt Steak",
    "Entraña de Ternera",
    "Onglet de Bœuf",
    "Rinder-Kronfleisch"
  ),
  "Hamburger di Wagyu": t(
    "Hamburger di Wagyu",
    "Burger z wołowiny Wagyu",
    "Wagyu Burger",
    "Hamburguesa de Wagyu",
    "Burger de Wagyu",
    "Wagyu-Burger"
  ),

  "Cotoletta di Pollo": t("Cotoletta di Pollo", "Kotlet z kurczaka w panierce", "Breaded Chicken Cutlet", "Escalope de Pollo", "Escalope de Poulet Panée", "Hähnchenschnitzel"),
  "Cotoletta di Cavallo": t("Cotoletta di Cavallo", "Kotlet z koniny w panierce", "Breaded Horse Meat Cutlet", "Escalope de Caballo", "Escalope de Cheval Panée", "Pferdeschnitzel"),
  "FETTINA DI CAVALLO": t("Fettina di Cavallo", "Plaster koniny", "Horse Meat Steak", "Filete de Caballo", "Tranche de Cheval", "Pferdesteak"),
  "Hamburger di Manzo Locale": t("Hamburger di Manzo Locale", "Burger z lokalnej wołowiny", "Local Beef Burger", "Hamburguesa de Ternera Local", "Burger de Bœuf Local", "Burger vom lokalen Rind"),
  "Capocollo di Maiale": t("Capocollo di Maiale", "Karkówka wieprzowa", "Pork Neck Steak", "Aguja de Cerdo", "Échine de Porc", "Schweinenacken"),
  "Salsiccia Sarda alla Griglia": t("Salsiccia Sarda alla Griglia", "Sardyńska kiełbasa z grilla", "Grilled Sardinian Sausage", "Salchicha Sarda a la Parrilla", "Saucisse Sarde Grillée", "Gegrillte sardische Wurst"),
  "Diaframma di Cavallo": t("Diaframma di Cavallo", "Przepona końska", "Horse Meat Skirt Steak", "Entraña de Caballo", "Onglet de Cheval", "Kronfleisch vom Pferd"),
  Entrecote: t("Entrecote", "Antrykot", "Ribeye Steak", "Entrecot", "Entrecôte", "Entrecôte"),
  "Costata di Manzo (Scottona)": t("Costata di Manzo (Scottona)", "Antrykot wołowy z kością (scottona)", "Beef Rib Steak (Scottona)", "Chuletón de Ternera (Scottona)", "Côte de Bœuf (Scottona)", "Rinder-Rippensteak (Scottona)"),
  "Coppetta Vetro": t("Coppetta Vetro", "Lody w szklanym pucharku", "Ice Cream in a Glass Cup", "Copa de Helado", "Coupe de Glace", "Eis im Glasbecher"),
  "Caffè Espresso / Macchiato": t("Caffè Espresso / Macchiato", "Espresso / macchiato", "Espresso / Macchiato", "Espresso / Macchiato", "Espresso / Macchiato", "Espresso / Macchiato"),
  "Caffè Dek / Macchiato": t("Caffè Dek / Macchiato", "Kawa bezkofeinowa / macchiato", "Decaf Coffee / Macchiato", "Café Descafeinado / Macchiato", "Café Décaféiné / Macchiato", "Entkoffeinierter Kaffee / Macchiato"),

  // ─── Contorni ────────────────────────────────────────────────
  "Caponata di Verdure": t(
    "Caponata di Verdure",
    "Caponata warzywna",
    "Vegetable Caponata",
    "Caponata de Verduras",
    "Caponata de Légumes",
    "Gemüse-Caponata"
  ),
  "Insalata Mista": t(
    "Insalata Mista",
    "Sałatka mieszana",
    "Mixed Salad",
    "Ensalada Mixta",
    "Salade Mixte",
    "Gemischter Salat"
  ),
  "Melanzane Fritte": t(
    "Melanzane Fritte",
    "Smażony bakłażan",
    "Fried Aubergines",
    "Berenjenas Fritas",
    "Aubergines Frites",
    "Frittierte Auberginen"
  ),
  "Patate al Forno": t(
    "Patate al Forno",
    "Ziemniaki z pieca",
    "Oven-Baked Potatoes",
    "Patatas al Horno",
    "Pommes de Terre au Four",
    "Ofenkartoffeln"
  ),
  "Patatine Fritte": t(
    "Patatine Fritte",
    "Frytki",
    "French Fries",
    "Patatas Fritas",
    "Frites",
    "Pommes frites"
  ),
  "Pomodorini con Rucola e Grana": t(
    "Pomodorini con Rucola e Grana",
    "Pomidorki z rukolą i grana padano",
    "Cherry Tomatoes with Rocket & Grana",
    "Tomates Cherry con Rúcula y Grana",
    "Tomates Cerises, Roquette & Grana",
    "Kirschtomaten mit Rucola & Grana"
  ),
  "Verdure Grigliate": t(
    "Verdure Grigliate",
    "Warzywa z grilla",
    "Grilled Vegetables",
    "Verduras a la Parrilla",
    "Légumes Grillés",
    "Gegrilltes Gemüse"
  ),

  // ─── Dessert & gelati ────────────────────────────────────────
  "Mascalzone alla Nutella": t(
    "Mascalzone alla Nutella",
    "Mascalzone z Nutellą",
    "Mascalzone with Nutella",
    "Mascalzone con Nutella",
    "Mascalzone au Nutella",
    "Mascalzone mit Nutella"
  ),
  "Pizza alla Nutella": t(
    "Pizza alla Nutella",
    "Pizza z Nutellą",
    "Nutella Pizza",
    "Pizza de Nutella",
    "Pizza au Nutella",
    "Nutella-Pizza"
  ),
  "Seadas Artigianale": t(
    "Seadas Artigianale",
    "Seadas domowe",
    "Homemade Seadas",
    "Seadas Artesanal",
    "Seadas Maison",
    "Hausgemachte Seadas"
  ),
  Cocco: t("Cocco", "Kokos", "Coconut", "Coco", "Noix de Coco", "Kokos"),
  Coppetta: t("Coppetta", "Pucharek lodów", "Ice Cream Cup", "Copa de Helado", "Coupe de Glace", "Eisbecher"),
  "Sorbetto al Limone": t(
    "Sorbetto al Limone",
    "Sorbet cytrynowy",
    "Lemon Sorbet",
    "Sorbete de Limón",
    "Sorbet au Citron",
    "Zitronensorbet"
  ),
  "Sorbetto al Limone con Vodka": t(
    "Sorbetto al Limone con Vodka",
    "Sorbet cytrynowy z wódką",
    "Lemon Sorbet with Vodka",
    "Sorbete de Limón con Vodka",
    "Sorbet au Citron à la Vodka",
    "Zitronensorbet mit Wodka"
  ),
  "Tartufo Bianco": t(
    "Tartufo Bianco",
    "Tartufo białe",
    "White Tartufo",
    "Tartufo Blanco",
    "Tartufo Blanc",
    "Tartufo Weiß"
  ),
  "Tartufo Nero": t(
    "Tartufo Nero",
    "Tartufo czarne",
    "Black Tartufo",
    "Tartufo Negro",
    "Tartufo Noir",
    "Tartufo Schwarz"
  ),

  // ─── Bibite & birre ──────────────────────────────────────────
  "Acqua Naturale": t(
    "Acqua Naturale",
    "Woda niegazowana",
    "Still Water",
    "Agua sin Gas",
    "Eau Plate",
    "Stilles Wasser"
  ),
  "Acqua Frizzante": t(
    "Acqua Frizzante",
    "Woda gazowana",
    "Sparkling Water",
    "Agua con Gas",
    "Eau Gazeuse",
    "Wasser mit Kohlensäure"
  ),
  "Tè Lipton al Limone": t(
    "Tè Lipton al Limone",
    "Lipton Ice Tea cytrynowy",
    "Lipton Iced Tea Lemon",
    "Té Lipton al Limón",
    "Thé Lipton Citron",
    "Lipton Eistee Zitrone"
  ),
  "Tè Lipton alla Pesca": t(
    "Tè Lipton alla Pesca",
    "Lipton Ice Tea brzoskwiniowy",
    "Lipton Iced Tea Peach",
    "Té Lipton de Melocotón",
    "Thé Lipton Pêche",
    "Lipton Eistee Pfirsich"
  ),
  "Spina Moretti": t(
    "Spina Moretti",
    "Moretti z beczki",
    "Moretti on Tap",
    "Moretti de Barril",
    "Moretti Pression",
    "Moretti vom Fass"
  ),
  "Ichnusa Non Filtrata": t(
    "Ichnusa Non Filtrata",
    "Ichnusa niefiltrowana",
    "Ichnusa Unfiltered",
    "Ichnusa sin Filtrar",
    "Ichnusa Non Filtrée",
    "Ichnusa Naturtrüb"
  ),
  "Ichnusa al Limone": t(
    "Ichnusa al Limone",
    "Ichnusa z cytryną",
    "Ichnusa Lemon",
    "Ichnusa con Limón",
    "Ichnusa Citron",
    "Ichnusa Zitrone"
  ),

  // ─── Vini della casa ─────────────────────────────────────────
  "vini-casa:Bianco": t("Bianco", "Białe", "White", "Blanco", "Blanc", "Weiß"),
  "vini-casa:Rosso": t("Rosso", "Czerwone", "Red", "Tinto", "Rouge", "Rot"),

  // ─── Caffetteria ─────────────────────────────────────────────
  "Caffè Espresso · Macchiato": t(
    "Caffè Espresso · Macchiato",
    "Espresso · macchiato",
    "Espresso · Macchiato",
    "Espresso · Macchiato",
    "Espresso · Macchiato",
    "Espresso · Macchiato"
  ),
  "Caffè Dek · Macchiato": t(
    "Caffè Dek · Macchiato",
    "Kawa bezkofeinowa · macchiato",
    "Decaf Coffee · Macchiato",
    "Café Descafeinado · Macchiato",
    "Café Décaféiné · Macchiato",
    "Entkoffeinierter Kaffee · Macchiato"
  ),
  "Caffè Americano": t(
    "Caffè Americano",
    "Kawa americano",
    "Americano",
    "Café Americano",
    "Café Américain",
    "Caffè Americano"
  ),
  "Caffè al Ginseng": t(
    "Caffè al Ginseng",
    "Kawa z żeń-szeniem",
    "Ginseng Coffee",
    "Café con Ginseng",
    "Café au Ginseng",
    "Ginseng-Kaffee"
  ),
  "Caffè d'Orzo": t(
    "Caffè d'Orzo",
    "Kawa jęczmienna",
    "Barley Coffee",
    "Café de Cebada",
    "Café d'Orge",
    "Gerstenkaffee"
  ),
  "Caffè Corretto": t(
    "Caffè Corretto",
    "Kawa z alkoholem",
    "Coffee with a Shot",
    "Café con Licor",
    "Café Arrosé",
    "Kaffee mit Schuss"
  ),
  "Caffè Corretto con Grappa": t(
    "Caffè Corretto con Grappa",
    "Kawa z grappą",
    "Coffee with Grappa",
    "Café con Grappa",
    "Café Arrosé à la Grappa",
    "Kaffee mit Grappa"
  ),
  "Cappuccino Dek": t(
    "Cappuccino Dek",
    "Cappuccino bezkofeinowe",
    "Decaf Cappuccino",
    "Cappuccino Descafeinado",
    "Cappuccino Décaféiné",
    "Entkoffeiniertes Cappuccino"
  ),
  "Tè · Tisana · Camomilla": t(
    "Tè · Tisana · Camomilla",
    "Herbata · napar ziołowy · rumianek",
    "Tea · Herbal Infusion · Chamomile",
    "Té · Infusión · Manzanilla",
    "Thé · Infusion · Camomille",
    "Tee · Kräutertee · Kamille"
  ),

  // ─── Amari e digestivi (tylko opisowe — marki zostają) ───────
  "Grappa Barricata": t(
    "Grappa Barricata",
    "Grappa leżakowana w beczce",
    "Barrel-Aged Grappa",
    "Grappa Envejecida en Barrica",
    "Grappa Vieillie en Fût",
    "Im Fass gereifter Grappa"
  ),
  "Grappa Bianca": t(
    "Grappa Bianca",
    "Grappa biała",
    "White Grappa",
    "Grappa Blanca",
    "Grappa Blanche",
    "Weißer Grappa"
  ),
  Liquirizia: t(
    "Liquirizia",
    "Likier lukrecjowy",
    "Liquorice Liqueur",
    "Licor de Regaliz",
    "Liqueur de Réglisse",
    "Lakritzlikör"
  ),
};

/** Nazwa pozycji w języku strony. Brak w słowniku = nazwa własna → bez zmian.
 *  `catId` rozstrzyga nazwy znaczące co innego w dwóch kategoriach. */
export const itemName = (name: string, locale: Locale, catId?: string): string =>
  (catId ? ITEMS[`${catId}:${name}`]?.[locale] : undefined) ?? ITEMS[name]?.[locale] ?? name;

/** Nazwa we WSZYSTKICH językach — do wyszukiwarki (wpiszesz „frytki",
 *  znajdzie „Patatine Fritte" i pokaże ją w języku strony). */
export const itemNameAll = (name: string, catId?: string): string[] => {
  const rec = (catId ? ITEMS[`${catId}:${name}`] : undefined) ?? ITEMS[name];
  return rec ? [name, ...LOCALES.map((l) => rec[l])] : [name];
};
