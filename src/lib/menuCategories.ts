import type { Locale } from "@/i18n/config";

// ============================================================
// Tłumaczenia tytułów, podpisów i przypisów kategorii menu.
// Struktura 1:1 z kartą drukowaną „Menù Spabi Next 2026".
// Nazwy własne dań (Focacce 2.0, Calzoni, Seadas…) zostają.
// Kolejność pól: it, pl, en, es, fr, de.
// ============================================================

type L6 = Record<Locale, string>;
const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({ it, pl, en, es, fr, de });

const TITLES: Record<string, L6> = {
  "antipasti-terra": t("Antipasti di Terra", "Przystawki z Lądu", "Starters from the Land", "Entrantes de Tierra", "Entrées de la Terre", "Vorspeisen vom Land"),
  "antipasti-mare": t("Antipasti dal Mare", "Przystawki z Morza", "Starters from the Sea", "Entrantes del Mar", "Entrées de la Mer", "Vorspeisen aus dem Meer"),
  "sfiziosita-fritte": t("Sfiziosità Fritte", "Smażone Przekąski", "Fried Bites", "Frituras", "Fritures", "Frittierte Häppchen"),
  "pizze-speciali": t("Pizze Speciali e Novità", "Pizze Specjalne i Nowości", "Special Pizzas & New Arrivals", "Pizzas Especiales y Novedades", "Pizzas Spéciales & Nouveautés", "Spezial-Pizzen & Neuheiten"),
  "pizze-bianche": t("Pizze Bianche", "Pizze Białe", "White Pizzas", "Pizzas Blancas", "Pizzas Blanches", "Weiße Pizzen"),
  calzoni: t("Calzoni", "Calzoni", "Calzoni", "Calzoni", "Calzoni", "Calzoni"),
  "pizze-classiche": t("Pizze Classiche", "Pizze Klasyczne", "Classic Pizzas", "Pizzas Clásicas", "Pizzas Classiques", "Klassische Pizzen"),
  aggiunte: t("Aggiunte", "Dodatki", "Extra Toppings", "Extras", "Suppléments", "Extras"),
  sostituzioni: t("Sostituzioni", "Zamiany", "Substitutions", "Sustituciones", "Substitutions", "Austausch"),
  focacce: t("Focacce 2.0", "Focacce 2.0", "Focaccia 2.0", "Focacce 2.0", "Focacce 2.0", "Focacce 2.0"),
  insalatone: t("Insalatone", "Duże Sałatki", "Big Salads", "Ensaladas Grandes", "Grandes Salades", "Große Salate"),
  primi: t("Primi Piatti", "Pierwsze Dania", "First Courses", "Primeros Platos", "Premiers Plats", "Erste Gänge"),
  "carni-fritte": t("Le Carni · Fritte", "Mięsa · Smażone", "Meats · Fried", "Carnes · Fritas", "Viandes · Frites", "Fleisch · Frittiert"),
  "carni-classiche": t("Le Carni · Classiche", "Mięsa · Klasyczne", "Meats · Classics", "Carnes · Clásicas", "Viandes · Classiques", "Fleisch · Klassiker"),
  "carni-speciali": t("Le Carni · Speciali", "Mięsa · Specjalne", "Meats · Special Cuts", "Carnes · Especiales", "Viandes · Spéciales", "Fleisch · Spezial"),
  contorni: t("Contorni", "Dodatki do dań", "Sides", "Guarniciones", "Accompagnements", "Beilagen"),
  aperitivi: t("Aperitivi", "Aperitify", "Aperitifs", "Aperitivos", "Apéritifs", "Aperitifs"),
  bevande: t("Bibite", "Napoje", "Soft Drinks", "Refrescos", "Boissons", "Getränke"),
  birre: t("Birre Classiche", "Piwa Klasyczne", "Classic Beers", "Cervezas Clásicas", "Bières Classiques", "Klassische Biere"),
  "birre-artigianali": t("Birre Artigianali", "Piwa Rzemieślnicze", "Craft Beers", "Cervezas Artesanales", "Bières Artisanales", "Craft-Biere"),
  vini: t("Vini", "Wina", "Wines", "Vinos", "Vins", "Weine"),
  "vini-casa": t("Vini della Casa", "Wina Domowe", "House Wines", "Vinos de la Casa", "Vins de la Maison", "Hausweine"),
  bollicine: t("Bollicine", "Wina Musujące", "Sparkling Wines", "Espumosos", "Bulles", "Schaumweine"),
  "vini-bianchi": t("Vini Bianchi", "Wina Białe", "White Wines", "Vinos Blancos", "Vins Blancs", "Weißweine"),
  "vini-rossi": t("Vini Rossi", "Wina Czerwone", "Red Wines", "Vinos Tintos", "Vins Rouges", "Rotweine"),
  dessert: t("Dessert della Casa", "Desery Domowe", "House Desserts", "Postres de la Casa", "Desserts Maison", "Hausgemachte Desserts"),
  gelati: t("Gelati e Semifreddi", "Lody i Semifreddo", "Ice Cream & Semifreddo", "Helados y Semifríos", "Glaces & Semifreddo", "Eis & Semifreddo"),
  caffetteria: t("Caffetteria", "Kawiarnia", "Coffee Bar", "Cafetería", "Cafés", "Kaffeebar"),
  amari: t("Amari e Digestivi", "Amari i Digestify", "Bitters & Digestifs", "Amargos y Digestivos", "Amers & Digestifs", "Amari & Digestifs"),
};

const KICKERS: Record<string, L6> = {
  "antipasti-terra": t("Antipasti e non…", "Przystawki i nie tylko…", "Starters and more…", "Entrantes y algo más…", "Entrées et plus encore…", "Vorspeisen und mehr…"),
  "antipasti-mare": t("Antipasti e non…", "Przystawki i nie tylko…", "Starters and more…", "Entrantes y algo más…", "Entrées et plus encore…", "Vorspeisen und mehr…"),
  "sfiziosita-fritte": t("Da condividere", "Do dzielenia", "To share", "Para compartir", "À partager", "Zum Teilen"),
  "pizze-speciali": t("Le nostre pizze", "Nasze pizze", "Our pizzas", "Nuestras pizzas", "Nos pizzas", "Unsere Pizzen"),
  "pizze-bianche": t("Le nostre pizze", "Nasze pizze", "Our pizzas", "Nuestras pizzas", "Nos pizzas", "Unsere Pizzen"),
  calzoni: t("Ripieni al forno", "Pieczone, nadziewane", "Baked & stuffed", "Rellenos al horno", "Fourrés au four", "Gefüllt & gebacken"),
  "pizze-classiche": t("Le nostre pizze", "Nasze pizze", "Our pizzas", "Nuestras pizzas", "Nos pizzas", "Unsere Pizzen"),
  aggiunte: t("Personalizza la pizza", "Skomponuj pizzę", "Customise your pizza", "Personaliza tu pizza", "Personnalisez votre pizza", "Pizza nach Wunsch"),
  sostituzioni: t("Su richiesta", "Na życzenie", "On request", "Bajo petición", "Sur demande", "Auf Wunsch"),
  focacce: t("Panini con impasto pizza", "Kanapki na cieście do pizzy", "Sandwiches on pizza dough", "Bocadillos con masa de pizza", "Sandwichs à la pâte à pizza", "Sandwiches aus Pizzateig"),
  insalatone: t("Fresca & abbondante", "Świeża i obfita", "Fresh & generous", "Fresca y abundante", "Fraîche & généreuse", "Frisch & reichlich"),
  primi: t("Dalla cucina", "Z kuchni", "From the kitchen", "De la cocina", "De la cuisine", "Aus der Küche"),
  "carni-fritte": t("Le carni", "Mięsa", "The meats", "Las carnes", "Les viandes", "Fleischgerichte"),
  "carni-classiche": t("Le carni", "Mięsa", "The meats", "Las carnes", "Les viandes", "Fleischgerichte"),
  "carni-speciali": t("Le carni", "Mięsa", "The meats", "Las carnes", "Les viandes", "Fleischgerichte"),
  contorni: t("Da accompagnare", "Na dodatek", "To go with", "Para acompañar", "Pour accompagner", "Zum Dazu"),
  aperitivi: t("Per iniziare", "Na początek", "To start", "Para empezar", "Pour commencer", "Zum Auftakt"),
  bevande: t("Da bere", "Do picia", "To drink", "Para beber", "À boire", "Zum Trinken"),
  birre: t("Alla spina e in bottiglia", "Z beczki i w butelce", "Draught & bottled", "De barril y en botella", "Pression & bouteille", "Vom Fass & aus der Flasche"),
  "birre-artigianali": t("Selezione del birrificio", "Wybór browaru", "Brewery selection", "Selección de la cervecería", "Sélection de la brasserie", "Brauerei-Auswahl"),
  vini: t("Cantine di Sardegna", "Winnice Sardynii", "Sardinian wineries", "Bodegas de Cerdeña", "Caves de Sardaigne", "Weingüter Sardiniens"),
  "vini-casa": t("Argiolas", "Argiolas", "Argiolas", "Argiolas", "Argiolas", "Argiolas"),
  bollicine: t("Le bollicine", "Bąbelki", "The bubbles", "Las burbujas", "Les bulles", "Perlage"),
  "vini-bianchi": t("Cantine di Sardegna", "Winnice Sardynii", "Sardinian wineries", "Bodegas de Cerdeña", "Caves de Sardaigne", "Weingüter Sardiniens"),
  "vini-rossi": t("Cantine di Sardegna", "Winnice Sardynii", "Sardinian wineries", "Bodegas de Cerdeña", "Caves de Sardaigne", "Weingüter Sardiniens"),
  dessert: t("Il finale", "Na koniec", "The finale", "El final", "La touche finale", "Der Abschluss"),
  gelati: t("Freddo & dolce", "Zimno i słodko", "Cold & sweet", "Frío y dulce", "Frais & sucré", "Kalt & süß"),
  caffetteria: t("Dopo il pasto", "Po posiłku", "After the meal", "Después de comer", "Après le repas", "Nach dem Essen"),
  amari: t("Per chiudere", "Na zakończenie", "To finish", "Para terminar", "Pour finir", "Zum Abschluss"),
};

// Przypisy pod kategoriami — te same treści co na karcie drukowanej.
const FN_PANE = t(
  "Serviti con pane della casa (1)",
  "Podawane z chlebem domowym (1)",
  "Served with our house bread (1)",
  "Servidos con pan de la casa (1)",
  "Servis avec le pain maison (1)",
  "Serviert mit hausgemachtem Brot (1)"
);

const FN_PIATTI_PANE = t(
  "I piatti sono accompagnati dal pane della casa (1)",
  "Dania podawane są z chlebem domowym (1)",
  "Dishes come with our house bread (1)",
  "Los platos se acompañan con pan de la casa (1)",
  "Les plats sont accompagnés du pain maison (1)",
  "Die Gerichte werden mit hausgemachtem Brot serviert (1)"
);

const FN_CARNI = t(
  "Le carni vengono servite con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». Si raccomanda di indicare il grado di cottura desiderato al momento dell'ordine.",
  "Mięsa podajemy z oliwą extra vergine emulgowaną z czosnkiem i pietruszką — prosimy zaznaczyć, jeśli bez okrasy. Prosimy też podać przy zamówieniu preferowany stopień wysmażenia.",
  "Meats are served with garlic & parsley E.V.O. oil — please ask for «no dressing» if you prefer. Kindly state your preferred doneness when ordering.",
  "Las carnes se sirven con aceite AOVE emulsionado con ajo y perejil — indique «sin aliño» si lo prefiere. Rogamos indicar el punto de cocción al hacer el pedido.",
  "Les viandes sont servies avec une huile d'olive vierge extra à l'ail et au persil — précisez «sans assaisonnement» si vous préférez. Merci d'indiquer la cuisson souhaitée lors de la commande.",
  "Das Fleisch wird mit Knoblauch-Petersilien-Olivenöl serviert — bitte «ohne Würzung» angeben, falls gewünscht. Bitte nennen Sie beim Bestellen den gewünschten Garpunkt."
);

const FN_BIRRE = t(
  "Le birre contengono glutine (1) e solfiti (12).",
  "Piwa zawierają gluten (1) i siarczyny (12).",
  "Beers contain gluten (1) and sulphites (12).",
  "Las cervezas contienen gluten (1) y sulfitos (12).",
  "Les bières contiennent du gluten (1) et des sulfites (12).",
  "Biere enthalten Gluten (1) und Sulfite (12)."
);

const FN_VINI = t(
  "Vini e bollicine contengono solfiti (12).",
  "Wina i musujące zawierają siarczyny (12).",
  "Wines and sparkling wines contain sulphites (12).",
  "Los vinos y espumosos contienen sulfitos (12).",
  "Les vins et les bulles contiennent des sulfites (12).",
  "Weine und Schaumweine enthalten Sulfite (12)."
);

const FOOTNOTES: Record<string, L6> = {
  "antipasti-terra": FN_PANE,
  "antipasti-mare": FN_PANE,
  insalatone: FN_PIATTI_PANE,
  focacce: t(
    "Condite con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». Salse a piacere: ketchup · maionese · senape · bbq · rosa · tabasco (le salse possono contenere 3 · 9 · 10 · 12).",
    "Podawane z oliwą extra vergine emulgowaną z czosnkiem i pietruszką — prosimy zaznaczyć, jeśli bez okrasy. Sosy do wyboru: ketchup · majonez · musztarda · bbq · różowy · tabasco (sosy mogą zawierać 3 · 9 · 10 · 12).",
    "Dressed with garlic & parsley E.V.O. oil — please ask for «no dressing» if you prefer. Sauces on request: ketchup · mayonnaise · mustard · bbq · pink · tabasco (sauces may contain 3 · 9 · 10 · 12).",
    "Aliñadas con aceite AOVE emulsionado con ajo y perejil — indique «sin aliño» si lo prefiere. Salsas a elegir: ketchup · mayonesa · mostaza · bbq · rosa · tabasco (las salsas pueden contener 3 · 9 · 10 · 12).",
    "Assaisonnées d'huile d'olive vierge extra à l'ail et au persil — précisez «sans assaisonnement» si vous préférez. Sauces au choix : ketchup · mayonnaise · moutarde · bbq · rose · tabasco (les sauces peuvent contenir 3 · 9 · 10 · 12).",
    "Mit Knoblauch-Petersilien-Olivenöl angemacht — bitte «ohne Würzung» angeben, falls gewünscht. Saucen nach Wahl: Ketchup · Mayonnaise · Senf · BBQ · Cocktail · Tabasco (Saucen können 3 · 9 · 10 · 12 enthalten)."
  ),
  primi: FN_PIATTI_PANE,
  "carni-classiche": FN_CARNI,
  "carni-speciali": FN_CARNI,
  contorni: t(
    "Le verdure grigliate sono condite con olio E.V.O. emulsionato all'aglio e prezzemolo — specificare nel caso di «non condimento». I piatti sono accompagnati dal pane della casa (1).",
    "Warzywa grillowane podajemy z oliwą extra vergine emulgowaną z czosnkiem i pietruszką — prosimy zaznaczyć, jeśli bez okrasy. Dania podawane są z chlebem domowym (1).",
    "Grilled vegetables are dressed with garlic & parsley E.V.O. oil — please ask for «no dressing» if you prefer. Dishes come with our house bread (1).",
    "Las verduras a la parrilla se aliñan con aceite AOVE con ajo y perejil — indique «sin aliño» si lo prefiere. Los platos se acompañan con pan de la casa (1).",
    "Les légumes grillés sont assaisonnés d'huile d'olive vierge extra à l'ail et au persil — précisez «sans assaisonnement» si vous préférez. Les plats sont accompagnés du pain maison (1).",
    "Das Grillgemüse wird mit Knoblauch-Petersilien-Olivenöl angemacht — bitte «ohne Würzung» angeben. Die Gerichte werden mit hausgemachtem Brot serviert (1)."
  ),
  birre: FN_BIRRE,
  "birre-artigianali": FN_BIRRE,
  vini: FN_VINI,
  "vini-casa": FN_VINI,
  bollicine: FN_VINI,
  "vini-bianchi": FN_VINI,
  "vini-rossi": FN_VINI,
  gelati: t(
    "I gelati e i semifreddi possono contenere tracce di 1 · 3 · 5 · 6 · 8",
    "Lody i semifreddo mogą zawierać śladowe ilości 1 · 3 · 5 · 6 · 8",
    "Ice creams and semifreddi may contain traces of 1 · 3 · 5 · 6 · 8",
    "Los helados y semifríos pueden contener trazas de 1 · 3 · 5 · 6 · 8",
    "Les glaces et semifreddi peuvent contenir des traces de 1 · 3 · 5 · 6 · 8",
    "Eis und Semifreddi können Spuren von 1 · 3 · 5 · 6 · 8 enthalten"
  ),
};

const known = (d: Record<string, L6>, id: string, locale: Locale, db?: string) =>
  // tłumaczenie obowiązuje, dopóki nikt nie zmienił włoskiego oryginału w panelu
  d[id] && (!db || d[id].it === db) ? d[id][locale] : undefined;
export const catTitle = (id: string, locale: Locale, fallback: string): string => known(TITLES, id, locale, fallback) ?? fallback;
export const catKicker = (id: string, locale: Locale, fallback?: string): string => KICKERS[id]?.[locale] ?? fallback ?? "";
export const catFootnote = (id: string, locale: Locale, fallback?: string): string => FOOTNOTES[id]?.[locale] ?? fallback ?? "";
