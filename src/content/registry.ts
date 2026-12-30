import type { Locale } from "@/i18n/config";

/**
 * KAŻDY tekst strony w jednym miejscu, w 6 językach.
 * Wartości stąd są domyślne. Zmiana z panelu /admin albo głosem przez bota trafia
 * do bazy (site_settings → site_content) i nadpisuje tekst o tym samym kluczu,
 * więc strony nie trzeba wdrażać ponownie.
 *
 * W długim opisie działa zapis [[akcja|słowo]]: słowo staje się przyciskiem.
 * Akcje: where, veranda, contact, call, order, hunger, lang, menu:<grupa lub kategoria>.
 */
export type L6 = Record<Locale, string>;
export type TextEntry = { group: string; label: string; long?: boolean; v: L6 };

const t = (it: string, pl: string, en: string, es: string, fr: string, de: string): L6 => ({ it, pl, en, es, fr, de });
const e = (group: string, label: string, v: L6, long = false): TextEntry => ({ group, label, v, long });

export const GROUPS = {
  hero: "Apertura",
  story: "Benvenuti",
  hunger: "Quanta fame hai?",
  menu: "Menù",
  where: "Dove siamo",
  contact: "Contatti",
  footer: "Fondo pagina",
  loader: "Caricamento",
  gate: "Sito chiuso",
  misc: "Varie",
  order: "Ordini online",
  chat: "Assistente",
  cta: "Pulsante in basso",
  news: "Novità via e-mail",
} as const;

export const TEXTS = {
  /* ── Google / karta przeglądarki ── */
  "meta.title": e("misc", "Titolo su Google", t(
    "Spabi Next, pizzeria a Santa Teresa Gallura",
    "Spabi Next, pizzeria w Santa Teresa Gallura",
    "Spabi Next, pizzeria in Santa Teresa Gallura",
    "Spabi Next, pizzería en Santa Teresa Gallura",
    "Spabi Next, pizzeria à Santa Teresa Gallura",
    "Spabi Next, Pizzeria in Santa Teresa Gallura")),
  "meta.description": e("misc", "Descrizione su Google", t(
    "Pizzeria e piccola ristorazione nel centro di Santa Teresa Gallura, accanto al Comune. Pranzo e cena, veranda, asporto e consegna la sera.",
    "Pizzeria i mała kuchnia w centrum Santa Teresa Gallura, obok urzędu gminy. Obiady i kolacje, weranda, na wynos i wieczorna dostawa.",
    "Pizzeria and small kitchen in the centre of Santa Teresa Gallura, next to the town hall. Lunch and dinner, veranda, takeaway and evening delivery.",
    "Pizzería y pequeña cocina en el centro de Santa Teresa Gallura, junto al Ayuntamiento. Comida y cena, veranda, para llevar y reparto por la noche.",
    "Pizzeria et petite restauration au centre de Santa Teresa Gallura, à côté de la mairie. Midi et soir, véranda, à emporter et livraison le soir.",
    "Pizzeria und kleine Küche im Zentrum von Santa Teresa Gallura, neben dem Rathaus. Mittags und abends, Veranda, zum Mitnehmen und abends Lieferung."), true),

  /* ── ładowanie ── */
  "loader.hungry": e("loader", "Parola al centro", t("Fame…?", "Głodny…?", "Hungry…?", "¿Hambre…?", "Faim…?", "Hunger…?")),
  "loader.ready": e("loader", "Quando è pronto", t("A tavola!", "Do stołu!", "Dig in!", "¡A la mesa!", "À table !", "Zu Tisch!")),

  /* ── hero ── */
  "hero.h1": e("hero", "Titolo per Google (non si vede)", t(
    "Spabi Next, pizzeria e piccola ristorazione a Santa Teresa Gallura",
    "Spabi Next, pizzeria i mała kuchnia w Santa Teresa Gallura",
    "Spabi Next, pizzeria and small kitchen in Santa Teresa Gallura",
    "Spabi Next, pizzería y pequeña cocina en Santa Teresa Gallura",
    "Spabi Next, pizzeria et petite restauration à Santa Teresa Gallura",
    "Spabi Next, Pizzeria und kleine Küche in Santa Teresa Gallura")),
  "status.open": e("hero", "Stato: aperti ({t} = ora)", t("Aperti ora, fino alle {t}", "Otwarte, do {t}", "Open now, until {t}", "Abierto ahora, hasta las {t}", "Ouvert, jusqu'à {t}", "Jetzt geöffnet, bis {t}")),
  "status.today": e("hero", "Stato: riapriamo oggi", t("Riapriamo oggi alle {t}", "Otwieramy dziś o {t}", "Back open today at {t}", "Abrimos hoy a las {t}", "On rouvre aujourd'hui à {t}", "Heute wieder ab {t}")),
  "status.day": e("hero", "Stato: riapriamo un altro giorno ({d})", t("Riapriamo {d} alle {t}", "Otwieramy: {d}, {t}", "Back open {d} at {t}", "Abrimos el {d} a las {t}", "On rouvre {d} à {t}", "Wieder offen: {d}, {t}")),
  "status.closed": e("hero", "Stato: chiusi", t("Al momento siamo chiusi", "Teraz mamy zamknięte", "We're closed at the moment", "Ahora estamos cerrados", "Nous sommes fermés pour le moment", "Zurzeit geschlossen")),
  "hours.title": e("hero", "Titolo orari", t("Orari", "Godziny", "Hours", "Horario", "Horaires", "Zeiten")),
  "hours.closed": e("hero", "Giorno di chiusura", t("chiuso", "zamknięte", "closed", "cerrado", "fermé", "geschlossen")),
  "hero.menu": e("hero", "Pulsante rosso", t("Vedi il menù", "Zobacz menu", "See the menu", "Ver el menú", "Voir le menu", "Zur Karte")),
  "hero.call": e("hero", "Secondo pulsante", t("Chiamaci", "Zadzwoń", "Call us", "Llámanos", "Appeler", "Anrufen")),
  "nav.open": e("misc", "Apri il pannello in alto", t("Contatti, orari e lingua", "Kontakt, godziny i język", "Contact, hours and language", "Contacto, horario e idioma", "Contact, horaires et langue", "Kontakt, Zeiten und Sprache")),
  "nav.prev": e("misc", "Freccia indietro", t("Indietro", "Wstecz", "Back", "Atrás", "Retour", "Zurück")),
  "nav.pause": e("misc", "Pausa", t("Pausa", "Pauza", "Pause", "Pausa", "Pause", "Pause")),
  "nav.play": e("misc", "Riprendi", t("Continua", "Wznów", "Play", "Continuar", "Reprendre", "Weiter")),
  "nav.next": e("misc", "Freccia avanti", t("Avanti", "Dalej", "Next", "Siguiente", "Suivant", "Weiter")),
  "nav.close": e("misc", "Chiudi", t("Chiudi", "Zamknij", "Close", "Cerrar", "Fermer", "Schließen")),
  "nav.lang": e("misc", "Lingua", t("Lingua", "Język", "Language", "Idioma", "Langue", "Sprache")),
  "hero.lights": e("hero", "Interruttore luci", t("Accendi o spegni le luci", "Zapal albo zgaś światła", "Switch the lights on or off", "Enciende o apaga las luces", "Allumer ou éteindre", "Licht an oder aus")),

  /* ── opis klienta ── */
  "story.title": e("story", "Titolo", t("Benvenuti da Spabi Next", "Witamy w Spabi Next", "Welcome to Spabi Next", "Bienvenidos a Spabi Next", "Bienvenue chez Spabi Next", "Willkommen bei Spabi Next")),
  "story.p1": e("story", "Testo 1, dove", t(
    "Pizzeria & Piccola Ristorazione nel centro del paese, [[where|fianco Comune]], con [[where|parcheggi vicini]] e un'ampia [[veranda|veranda accogliente]], accessibile anche a chi ha disabilità.",
    "Pizzeria i mała kuchnia w centrum miasteczka, [[where|tuż obok urzędu gminy]], z [[where|parkingami w pobliżu]] i dużą, [[veranda|przytulną werandą]], dostępną także dla osób z niepełnosprawnościami.",
    "A pizzeria and small kitchen in the centre of town, [[where|next to the town hall]], with [[where|parking nearby]] and a large, [[veranda|welcoming veranda]] that is accessible to guests with disabilities.",
    "Pizzería y pequeña cocina en el centro del pueblo, [[where|junto al Ayuntamiento]], con [[where|aparcamiento cerca]] y una amplia [[veranda|veranda acogedora]], accesible también para personas con discapacidad.",
    "Pizzeria et petite restauration au centre du village, [[where|à côté de la mairie]], avec des [[where|parkings tout près]] et une grande [[veranda|véranda accueillante]], accessible aussi aux personnes handicapées.",
    "Pizzeria und kleine Küche mitten im Ort, [[where|neben dem Rathaus]], mit [[where|Parkplätzen in der Nähe]] und einer großen, [[veranda|gemütlichen Veranda]], auch für Gäste mit Behinderung zugänglich."), true),
  "story.p2": e("story", "Testo 2, come", t(
    "[[hours|Aperti a pranzo e cena]], potete scegliere se mangiare da noi, prendere [[order|da asporto]] o, la sera, ricevere il vostro ordine comodamente [[call|a domicilio]].",
    "[[hours|Otwarte na obiad i kolację]]. Możecie zjeść u nas, wziąć [[order|na wynos]] albo wieczorem zamówić [[call|z dostawą do domu]].",
    "[[hours|Open for lunch and dinner]]. Eat in with us, [[order|take it away]] or, in the evening, have your order [[call|delivered to your door]].",
    "[[hours|Abierto a mediodía y por la noche]]. Podéis comer aquí, pedir [[order|para llevar]] o, por la noche, recibir vuestro pedido cómodamente [[call|a domicilio]].",
    "[[hours|Ouvert midi et soir]] : mangez chez nous, prenez [[order|à emporter]] ou, le soir, faites-vous [[call|livrer à domicile]].",
    "[[hours|Mittags und abends geöffnet]]. Esst bei uns, nehmt es [[order|zum Mitnehmen]] oder lasst euch abends bequem [[call|nach Hause liefern]]."), true),
  "story.p3": e("story", "Testo 3, cosa", t(
    "Proponiamo una grande varietà di [[menu:pizza|pizze]], [[menu:focacce|focacce]], [[menu:antipasti-terra|antipasti]], [[menu:sfiziosita-fritte|sfiziosità fritte]], [[menu:carni-classiche|carni]], [[menu:contorni|contorni]] e [[menu:dessert|dessert della casa]], il tutto accompagnato da ottime [[menu:birre-artigianali|birre artigianali]] e [[menu:vini-bianchi|vini del territorio]].",
    "Mamy duży wybór: [[menu:pizza|pizze]], [[menu:focacce|focacce]], [[menu:antipasti-terra|przystawki]], [[menu:sfiziosita-fritte|smażone przekąski]], [[menu:carni-classiche|mięsa]], [[menu:contorni|dodatki]] i [[menu:dessert|domowe desery]], a do tego świetne [[menu:birre-artigianali|piwa rzemieślnicze]] i [[menu:vini-bianchi|lokalne wina]].",
    "There's plenty to choose from: [[menu:pizza|pizzas]], [[menu:focacce|focaccias]], [[menu:antipasti-terra|starters]], [[menu:sfiziosita-fritte|fried bites]], [[menu:carni-classiche|meats]], [[menu:contorni|sides]] and [[menu:dessert|house desserts]], with excellent [[menu:birre-artigianali|craft beers]] and [[menu:vini-bianchi|local wines]].",
    "Ofrecemos una gran variedad de [[menu:pizza|pizzas]], [[menu:focacce|focaccias]], [[menu:antipasti-terra|entrantes]], [[menu:sfiziosita-fritte|frituras]], [[menu:carni-classiche|carnes]], [[menu:contorni|guarniciones]] y [[menu:dessert|postres de la casa]], con excelentes [[menu:birre-artigianali|cervezas artesanales]] y [[menu:vini-bianchi|vinos de la zona]].",
    "Un grand choix de [[menu:pizza|pizzas]], [[menu:focacce|focaccias]], [[menu:antipasti-terra|entrées]], [[menu:sfiziosita-fritte|fritures]], [[menu:carni-classiche|viandes]], [[menu:contorni|accompagnements]] et [[menu:dessert|desserts maison]], avec d'excellentes [[menu:birre-artigianali|bières artisanales]] et des [[menu:vini-bianchi|vins du terroir]].",
    "Die Auswahl ist groß: [[menu:pizza|Pizzen]], [[menu:focacce|Focacce]], [[menu:antipasti-terra|Vorspeisen]], [[menu:sfiziosita-fritte|Frittiertes]], [[menu:carni-classiche|Fleisch]], [[menu:contorni|Beilagen]] und [[menu:dessert|hausgemachte Desserts]], dazu sehr gute [[menu:birre-artigianali|Craft-Biere]] und [[menu:vini-bianchi|Weine aus der Region]]."), true),
  "story.p4": e("story", "Testo 4, per chi", t(
    "Siamo un locale dinamico, adatto a tutti: dal [[hunger|lavoratore che cerca un pasto veloce ed economico]], alle [[hunger|famiglie con bambini]], alle [[hunger|coppie]] e a chi vuole semplicemente stare bene a tavola.",
    "Jesteśmy miejscem dla każdego: dla [[hunger|pracujących, którzy chcą zjeść szybko i niedrogo]], dla [[hunger|rodzin z dziećmi]], dla [[hunger|par]] i dla tych, którzy po prostu lubią dobrze posiedzieć przy stole.",
    "We're a lively place that suits everyone: [[hunger|workers after a quick, affordable meal]], [[hunger|families with children]], [[hunger|couples]] and anyone who simply enjoys a good table.",
    "Somos un local dinámico, para todos: desde [[hunger|quien trabaja y busca una comida rápida y económica]] hasta [[hunger|familias con niños]], [[hunger|parejas]] y quien simplemente quiere estar a gusto en la mesa.",
    "Un lieu vivant, pour tout le monde : [[hunger|ceux qui travaillent et veulent manger vite et pas cher]], [[hunger|les familles avec enfants]], [[hunger|les couples]] et tous ceux qui aiment simplement être bien à table.",
    "Bei uns passt es für alle: für [[hunger|Berufstätige, die schnell und günstig essen wollen]], für [[hunger|Familien mit Kindern]], für [[hunger|Paare]] und für alle, die einfach gern gut am Tisch sitzen."), true),
  "story.p5": e("story", "Testo 5, extra", t(
    "I vostri amici a quattro zampe sono sempre graditi e coccolati, accettiamo tutti i tipi di carte di credito e disponiamo di [[lang|menù multilingue]].",
    "Wasi czworonożni przyjaciele są zawsze mile widziani i wygłaskani, przyjmujemy wszystkie karty płatnicze i mamy [[lang|menu w wielu językach]].",
    "Your four-legged friends are always welcome and always fussed over, we take all credit cards, and our [[lang|menu comes in several languages]].",
    "Vuestros amigos de cuatro patas son siempre bienvenidos y mimados, aceptamos todo tipo de tarjetas de crédito y tenemos [[lang|menú en varios idiomas]].",
    "Vos amis à quatre pattes sont toujours les bienvenus et choyés, nous acceptons toutes les cartes de crédit et proposons un [[lang|menu multilingue]].",
    "Eure vierbeinigen Freunde sind immer willkommen und werden verwöhnt, wir nehmen alle Kreditkarten und haben eine [[lang|mehrsprachige Speisekarte]]."), true),

  /* ── pomocnik głodu ── */
  "hunger.title": e("hunger", "Titolo", t("Quanta fame hai?", "Ile masz głodu?", "How hungry are you?", "¿Cuánta hambre tienes?", "Tu as faim comment ?", "Wie hungrig bist du?")),
  "hunger.sub": e("hunger", "Sottotitolo", t("Sposta il morso: ti proponiamo cosa ordinare, dal menù di oggi.", "Przesuń, a podpowiemy, co zamówić z dzisiejszego menu.", "Slide it and we'll suggest what to order from today's menu.", "Deslízalo y te proponemos qué pedir del menú de hoy.", "Fais glisser : on te propose quoi commander au menu du jour.", "Schieb den Regler, wir schlagen dir etwas aus der heutigen Karte vor.")),
  "hunger.l1": e("hunger", "Livello 1", t("Uno sfizio", "Mała zachcianka", "Just a nibble", "Un capricho", "Une petite envie", "Nur ein Häppchen")),
  "hunger.l2": e("hunger", "Livello 2", t("Un languorino", "Lekki głód", "A bit peckish", "Un gusanillo", "Un petit creux", "Kleiner Hunger")),
  "hunger.l3": e("hunger", "Livello 3", t("Fame", "Głód", "Hungry", "Hambre", "Faim", "Hunger")),
  "hunger.l4": e("hunger", "Livello 4", t("Tanta fame", "Duży głód", "Very hungry", "Mucha hambre", "Très faim", "Großer Hunger")),
  "hunger.l5": e("hunger", "Livello 5", t("Fame da lupi", "Wilczy głód", "Starving", "Hambre de lobo", "Une faim de loup", "Bärenhunger")),
  "hunger.solo": e("hunger", "Per chi: uno", t("Pausa veloce", "Szybka przerwa", "Quick break", "Pausa rápida", "Pause rapide", "Schnelle Pause")),
  "hunger.pair": e("hunger", "Per chi: due", t("In due", "We dwoje", "For two", "En pareja", "À deux", "Zu zweit")),
  "hunger.family": e("hunger", "Per chi: famiglia", t("In famiglia", "Z rodziną", "With family", "En familia", "En famille", "Mit Familie")),
  "hunger.noMeat": e("hunger", "Filtro senza carne", t("senza carne", "bez mięsa", "no meat", "sin carne", "sans viande", "ohne Fleisch")),
  "hunger.noMilk": e("hunger", "Filtro senza latte", t("senza latte", "bez mleka", "no milk", "sin leche", "sans lait", "ohne Milch")),
  "hunger.ticket": e("hunger", "Titolo della comanda", t("La tua comanda", "Twoje zamówienie", "Your order slip", "Tu comanda", "Ta commande", "Dein Bon")),
  "hunger.total": e("hunger", "Totale", t("Totale", "Razem", "Total", "Total", "Total", "Summe")),
  "hunger.cover": e("hunger", "Riga coperto ({n} persone)", t("Coperto e servizio × {n}", "Nakrycie i obsługa × {n}", "Cover and service × {n}", "Cubierto y servicio × {n}", "Couvert et service × {n}", "Gedeck und Service × {n}")),
  "hunger.next": e("hunger", "Pulsante altra idea", t("Un'altra idea", "Inny pomysł", "Another idea", "Otra idea", "Une autre idée", "Andere Idee")),
  "hunger.add": e("hunger", "Aggiungi all'ordine", t("Metti nell'ordine", "Dodaj do zamówienia", "Add to order", "Añadir al pedido", "Ajouter à la commande", "In die Bestellung")),
  "hunger.empty": e("hunger", "Nessuna proposta", t("Con questi filtri resta poco. Prova a toglierne uno.", "Z tymi filtrami niewiele zostaje. Wyłącz jeden z nich.", "Not much left with these filters. Try removing one.", "Con estos filtros queda poco. Prueba a quitar uno.", "Avec ces filtres, il reste peu de choix. Enlèves-en un.", "Mit diesen Filtern bleibt wenig übrig. Nimm einen heraus.")),
  "hunger.allergy": e("hunger", "Avviso allergie", t("In caso di allergie avvisate sempre il personale.", "Przy alergiach zawsze uprzedźcie obsługę.", "If you have allergies, always tell our staff.", "En caso de alergias, avisad siempre al personal.", "En cas d'allergie, prévenez toujours l'équipe.", "Bei Allergien bitte immer dem Personal Bescheid geben."), true),

  /* ── menu ── */
  "menu.title": e("menu", "Titolo", t("Menù", "Menu", "Menu", "Menú", "Menu", "Speisekarte")),
  "menu.g.start": e("menu", "Gruppo 1", t("Per iniziare", "Na start", "To start", "Para empezar", "Pour commencer", "Zum Start")),
  "menu.g.pizza": e("menu", "Gruppo 2", t("Pizze", "Pizze", "Pizzas", "Pizzas", "Pizzas", "Pizzen")),
  "menu.g.kitchen": e("menu", "Gruppo 3", t("Cucina", "Kuchnia", "Kitchen", "Cocina", "Cuisine", "Küche")),
  "menu.g.sweet": e("menu", "Gruppo 4", t("Dolci", "Słodkie", "Sweet", "Dulces", "Desserts", "Süßes")),
  "menu.g.drink": e("menu", "Gruppo 5", t("Da bere", "Do picia", "Drinks", "Bebidas", "Boissons", "Getränke")),
  "menu.search": e("menu", "Cerca", t("Cerca un piatto o un ingrediente", "Szukaj dania albo składnika", "Search a dish or ingredient", "Busca un plato o ingrediente", "Chercher un plat ou un ingrédient", "Gericht oder Zutat suchen")),
  "menu.choose": e("menu", "Elenco delle categorie", t("Scegli la categoria", "Wybierz kategorię", "Choose a category", "Elige la categoría", "Choisis la catégorie", "Kategorie wählen")),
  "menu.filter": e("menu", "Filtri: titolo", t("Filtri", "Filtry", "Filters", "Filtros", "Filtres", "Filter")),
  "menu.f.noMeat": e("menu", "Filtro senza carne", t("Senza carne", "Bez mięsa", "No meat", "Sin carne", "Sans viande", "Ohne Fleisch")),
  "menu.f.noFish": e("menu", "Filtro senza pesce", t("Senza pesce", "Bez ryb i owoców morza", "No fish or seafood", "Sin pescado ni marisco", "Sans poisson ni fruits de mer", "Ohne Fisch und Meeresfrüchte")),
  "menu.f.hot": e("menu", "Filtro piccante", t("Piccante", "Na ostro", "Spicy", "Picante", "Épicé", "Scharf")),
  "menu.f.cheap": e("menu", "Filtro ordina per prezzo", t("Prima i più economici", "Najpierw najtańsze", "Cheapest first", "Primero lo más barato", "Les moins chers d'abord", "Günstigste zuerst")),
  "menu.f.max": e("menu", "Filtro prezzo ({p} = importo)", t("Fino a {p}", "Do {p}", "Up to {p}", "Hasta {p}", "Jusqu'à {p}", "Bis {p}")),
  "menu.f.any": e("menu", "Filtro prezzo: qualsiasi", t("Qualsiasi prezzo", "Każda cena", "Any price", "Cualquier precio", "Tous les prix", "Jeder Preis")),
  "menu.f.avoid": e("menu", "Filtro allergeni", t("Evito", "Unikam", "I avoid", "Evito", "J'évite", "Ich vermeide")),
  "menu.f.note": e("menu", "Nota sugli allergeni nei filtri", t("Mostriamo solo i piatti con gli allergeni indicati. Avvisate comunque sempre il personale.", "Pokazujemy tylko dania z podanymi alergenami. I tak zawsze uprzedźcie obsługę.", "We only show dishes with listed allergens. Please always tell our staff anyway.", "Solo mostramos platos con alérgenos indicados. Avisad siempre al personal de todos modos.", "Seuls les plats aux allergènes indiqués sont affichés. Prévenez quand même toujours l'équipe.", "Wir zeigen nur Gerichte mit angegebenen Allergenen. Bitte sagt trotzdem immer dem Personal Bescheid."), true),
  "menu.f.show": e("menu", "Filtri: mostra ({n} = quanti)", t("Mostra {n}", "Pokaż {n}", "Show {n}", "Mostrar {n}", "Afficher {n}", "{n} anzeigen")),
  "menu.f.clear": e("menu", "Filtri: azzera", t("Azzera", "Wyczyść", "Clear", "Borrar", "Effacer", "Zurücksetzen")),
  "menu.photo": e("menu", "Didascalia sotto la foto generata", t("Foto indicativa", "Zdjęcie poglądowe", "Illustrative photo", "Foto orientativa", "Photo d'illustration", "Beispielbild")),
  "menu.photoNote": e("menu", "Nota sulle foto", t("Le foto sono indicative, create al computer dagli ingredienti: il piatto vero può essere diverso.", "Zdjęcia są poglądowe, stworzone komputerowo na podstawie składników: prawdziwe danie może wyglądać inaczej.", "Photos are illustrative, computer-made from the ingredients: the real dish may look different.", "Las fotos son orientativas, creadas por ordenador a partir de los ingredientes: el plato real puede ser distinto.", "Photos d'illustration créées par ordinateur à partir des ingrédients : le vrai plat peut être différent.", "Die Bilder sind Beispiele, am Computer aus den Zutaten erstellt: Das echte Gericht kann anders aussehen."), true),
  "menu.none": e("menu", "Nessun risultato", t("Niente con questo nome. Prova con un ingrediente.", "Nic takiego nie ma. Spróbuj wpisać składnik.", "Nothing by that name. Try an ingredient.", "Nada con ese nombre. Prueba con un ingrediente.", "Rien à ce nom. Essaie un ingrédient.", "Nichts gefunden. Versuch es mit einer Zutat.")),
  "menu.contains": e("menu", "Contiene (allergeni)", t("Contiene", "Zawiera", "Contains", "Contiene", "Contient", "Enthält")),
  "menu.noAllergens": e("menu", "Allergeni non indicati", t("Allergeni non indicati qui: chiedete al personale", "Alergeny nie są tu podane: zapytajcie obsługę", "Allergens not listed here: please ask our staff", "Alérgenos no indicados aquí: preguntad al personal", "Allergènes non indiqués ici : demandez à l'équipe", "Allergene hier nicht angegeben: bitte das Personal fragen")),
  "menu.info": e("menu", "Titolo informazioni", t("Buono a sapersi", "Dobrze wiedzieć", "Good to know", "Bueno saberlo", "Bon à savoir", "Gut zu wissen")),

  "wifi.android": e("menu", "Wi-Fi: istruzioni Android ({n} = rete)", t("Nelle impostazioni Wi-Fi tocca {n} e incolla la password: è già copiata.", "W ustawieniach Wi-Fi dotknij {n} i wklej hasło, już jest skopiowane.", "In your Wi-Fi settings tap {n} and paste the password, it's already copied.", "En los ajustes de Wi-Fi toca {n} y pega la contraseña: ya está copiada.", "Dans les réglages Wi-Fi, touche {n} et colle le mot de passe, il est déjà copié.", "Tippe in den WLAN-Einstellungen auf {n} und füge das Passwort ein, es ist schon kopiert."), true),
  "wifi.ios": e("menu", "Wi-Fi: istruzioni iPhone ({n} = rete)", t("Tieni premuto il codice e accedi alla rete. Oppure apri Impostazioni, Wi-Fi, {n} e incolla la password: è già copiata.", "Przytrzymaj kod palcem i dołącz do sieci. Albo otwórz Ustawienia, Wi-Fi, {n} i wklej hasło, już jest skopiowane.", "Touch and hold the code and join the network. Or open Settings, Wi-Fi, {n} and paste the password, it's already copied.", "Mantén pulsado el código y únete a la red. O abre Ajustes, Wi-Fi, {n} y pega la contraseña: ya está copiada.", "Maintiens le doigt sur le code et rejoins le réseau. Ou ouvre Réglages, Wi-Fi, {n} et colle le mot de passe, il est déjà copié.", "Halte den Code gedrückt und tritt dem Netzwerk bei. Oder öffne Einstellungen, WLAN, {n} und füge das Passwort ein, es ist schon kopiert."), true),
  "wifi.friends": e("menu", "Wi-Fi: per chi è al tavolo", t("Chi è al tavolo con te può inquadrare il codice.", "Reszta stolika może zeskanować kod aparatem.", "Everyone else at the table can scan the code.", "Los demás de la mesa pueden escanear el código.", "Le reste de la table peut scanner le code.", "Alle anderen am Tisch können den Code scannen.")),
  "wifi.ask": e("menu", "Wi-Fi: password non inserita", t("La password ve la diamo al tavolo.", "Hasło podamy przy stoliku.", "We'll give you the password at the table.", "La contraseña os la damos en la mesa.", "On vous donne le mot de passe à table.", "Das Passwort bekommt ihr am Tisch.")),

  /* ── dojazd ── */
  "where.title": e("where", "Titolo", t("Siamo di fianco al Comune", "Jesteśmy obok urzędu gminy", "We're next to the town hall", "Estamos junto al Ayuntamiento", "On est à côté de la mairie", "Wir sind neben dem Rathaus")),
  "where.hint": e("where", "Come riconoscerci", t("Ci riconoscete dal pannello con la Sardegna, accanto all'ingresso.", "Poznacie nas po panelu z Sardynią przy wejściu.", "Look for the panel with Sardinia on it, right by the entrance.", "Nos reconoceréis por el panel con Cerdeña, junto a la entrada.", "Repérez le panneau avec la Sardaigne, à côté de l'entrée.", "Ihr erkennt uns an der Tafel mit Sardinien neben dem Eingang."), true),
  "where.go": e("where", "Pulsante indicazioni", t("Portami lì", "Prowadź", "Take me there", "Llévame", "M'y emmener", "Hinführen")),
  "where.map": e("where", "Pulsante mappa", t("Apri la mappa", "Pokaż mapę", "Open the map", "Abrir el mapa", "Ouvrir la carte", "Karte öffnen")),
  "where.f1": e("where", "Dettaglio 1", t("Parcheggi vicini", "Parking w pobliżu", "Parking nearby", "Aparcamiento cerca", "Parkings tout près", "Parkplätze in der Nähe")),
  "where.f2": e("where", "Dettaglio 2", t("Accessibile a chi ha disabilità", "Dostępne dla osób z niepełnosprawnościami", "Accessible to guests with disabilities", "Accesible para personas con discapacidad", "Accessible aux personnes handicapées", "Für Gäste mit Behinderung zugänglich")),
  "where.f3": e("where", "Dettaglio 3", t("Cani benvenuti", "Psy mile widziane", "Dogs welcome", "Perros bienvenidos", "Chiens bienvenus", "Hunde willkommen")),
  "where.f4": e("where", "Dettaglio 4", t("Tutte le carte di credito", "Wszystkie karty płatnicze", "All credit cards", "Todas las tarjetas", "Toutes les cartes de crédit", "Alle Kreditkarten")),

  /* ── kontakt ── */
  "contact.title": e("contact", "Titolo", t("Diteci tutto", "Napiszcie do nas", "Talk to us", "Contadnos", "Dites-nous tout", "Schreibt uns")),
  "contact.sub": e("contact", "Sottotitolo", t("Domande, feste, allergie o un saluto al pizzaiolo. Vi rispondiamo noi, nella vostra lingua.", "Pytania, imprezy, alergie albo pozdrowienia dla pizzaiolo. Odpiszemy w Waszym języku.", "Questions, parties, allergies or a hello to the pizza maker. We'll reply in your language.", "Preguntas, fiestas, alergias o un saludo al pizzero. Os respondemos en vuestro idioma.", "Questions, fêtes, allergies ou un bonjour au pizzaïolo. On vous répond dans votre langue.", "Fragen, Feiern, Allergien oder ein Gruß an den Pizzabäcker. Wir antworten in eurer Sprache."), true),
  "contact.name": e("contact", "Campo nome", t("Come ti chiami", "Jak masz na imię", "Your name", "Cómo te llamas", "Ton nom", "Dein Name")),
  "contact.phone": e("contact", "Campo telefono", t("Il tuo numero", "Twój numer", "Your number", "Tu número", "Ton numéro", "Deine Nummer")),
  "contact.email": e("contact", "Campo email", t("Email, se vuoi la conferma", "E-mail, jeśli chcesz potwierdzenie", "Email, if you'd like a confirmation", "Email, si quieres confirmación", "E-mail, si tu veux une confirmation", "E-Mail, falls du eine Bestätigung willst")),
  "contact.body": e("contact", "Campo messaggio", t("Cosa possiamo fare per te?", "Jak możemy pomóc?", "What can we do for you?", "¿Qué podemos hacer por ti?", "Que peut-on faire pour toi ?", "Was können wir für dich tun?")),
  "contact.send": e("contact", "Invia messaggio", t("Invia il messaggio", "Wyślij wiadomość", "Send the message", "Enviar el mensaje", "Envoyer le message", "Nachricht senden")),
  "contact.sending": e("contact", "Invio in corso", t("Un attimo…", "Chwilka…", "One moment…", "Un momento…", "Un instant…", "Moment…")),
  "contact.ok": e("contact", "Messaggio inviato", t("Messaggio inviato. Ti rispondiamo presto.", "Wiadomość wysłana. Odpowiemy niedługo.", "Message sent. We'll get back to you soon.", "Mensaje enviado. Te respondemos pronto.", "Message envoyé. On te répond vite.", "Nachricht gesendet. Wir melden uns bald.")),
  "contact.seal": e("contact", "Timbro sulla scatola", t("Grazie!", "Dzięki!", "Thanks!", "¡Gracias!", "Merci !", "Danke!")),
  "contact.error": e("contact", "Errore di invio", t("Non è partito. Riprova oppure chiamaci al {p}.", "Nie wysłało się. Spróbuj jeszcze raz albo zadzwoń: {p}.", "It didn't send. Try again or call us on {p}.", "No se ha enviado. Inténtalo de nuevo o llámanos al {p}.", "L'envoi a échoué. Réessaie ou appelle-nous au {p}.", "Nicht gesendet. Versuch es noch einmal oder ruf uns an: {p}.")),
  "contact.needPhone": e("contact", "Manca il telefono", t("Serve un numero per risponderti.", "Potrzebujemy numeru, żeby odpowiedzieć.", "We need a number to get back to you.", "Necesitamos un número para responderte.", "Il nous faut un numéro pour te répondre.", "Wir brauchen eine Nummer, um zu antworten.")),
  "contact.again": e("contact", "Scrivi ancora", t("Scrivine un altro", "Napisz kolejną", "Write another", "Escribir otro", "En écrire un autre", "Noch eine schreiben")),
  "contact.search": e("contact", "Cerca paese", t("Cerca paese", "Szukaj kraju", "Search country", "Buscar país", "Chercher un pays", "Land suchen")),

  /* ── stopka ── */
  "footer.thanks": e("footer", "Ringraziamento", t(
    "Ringraziandovi per la vostra preferenza, non ci rimane altro che augurarvi",
    "Dziękujemy, że wybieracie właśnie nas. Pozostaje nam tylko życzyć Wam:",
    "Thank you for choosing us. All that's left to say is",
    "Gracias por elegirnos. Solo nos queda desearos",
    "Merci de nous avoir choisis. Il ne nous reste plus qu'à vous souhaiter",
    "Danke, dass ihr euch für uns entschieden habt. Uns bleibt nur noch zu sagen:"), true),
  "footer.wish": e("footer", "Augurio grande", t("Buon appetito", "Smacznego", "Buon appetito", "Buen provecho", "Bon appétit", "Guten Appetit")),
  "footer.rights": e("footer", "Diritti", t("Tutti i diritti riservati", "Wszelkie prawa zastrzeżone", "All rights reserved", "Todos los derechos reservados", "Tous droits réservés", "Alle Rechte vorbehalten")),

  /* ── strona zablokowana ── */
  "gate.title": e("gate", "Titolo", t("Il forno si sta scaldando", "Piec się rozgrzewa", "The oven is warming up", "El horno se está calentando", "Le four chauffe", "Der Ofen heizt gerade auf")),
  "gate.sub": e("gate", "Testo", t("Il nuovo sito arriva presto. Intanto siamo aperti in piazza e al telefono.", "Nowa strona już niedługo. A lokal i telefon działają normalnie.", "The new site is coming soon. Meanwhile, find us in the square or on the phone.", "La nueva web llega pronto. Mientras tanto, estamos en la plaza y al teléfono.", "Le nouveau site arrive bientôt. En attendant, on est sur la place et au téléphone.", "Die neue Seite kommt bald. Bis dahin findet ihr uns am Platz und am Telefon."), true),
  "gate.password": e("gate", "Campo password", t("Password", "Hasło", "Password", "Contraseña", "Mot de passe", "Passwort")),
  "gate.enter": e("gate", "Pulsante entra", t("Entra", "Wejdź", "Enter", "Entrar", "Entrer", "Eintreten")),
  "gate.wrong": e("gate", "Password errata", t("Password errata", "Złe hasło", "Wrong password", "Contraseña incorrecta", "Mot de passe incorrect", "Falsches Passwort")),

  /* ── okna prawne: akapity oddzielone pustą linią, pierwsza linia to nagłówek ── */
  "legal.privacy": e("footer", "Privacy: titolo", t("Privacy", "Prywatność", "Privacy", "Privacidad", "Confidentialité", "Datenschutz")),
  "legal.privacyText": e("footer", "Privacy: testo (paragrafi separati da una riga vuota, la prima riga è il titolo)", t("Chi tratta i dati\n{company}, {street}, {city}. Per ogni richiesta: {email}, {phone}.\n\nQuali dati\nNome, telefono, email e il messaggio che scrivi nel modulo. Se ordini online, anche il tuo ordine.\n\nPerché\nSolo per risponderti e per preparare quello che ordini. Non vendiamo i dati e non facciamo pubblicità.\n\nChi li vede\nIl nostro staff e i servizi che fanno funzionare il sito: hosting, archivio dei messaggi, email, Telegram e la traduzione automatica dei messaggi in italiano.\n\nPer quanto tempo\nIl tempo necessario a gestire la richiesta e a rispettare gli obblighi di legge.\n\nI tuoi diritti (GDPR)\nPuoi chiedere di vedere, correggere o cancellare i tuoi dati scrivendo a {email}. Puoi anche rivolgerti al Garante per la protezione dei dati personali.\n\nCookie e mappa\nRicordiamo solo la lingua che scegli. Niente statistiche e niente pubblicità. La mappa di Google si carica quando la apri tu.", "Kto przetwarza dane\n{company}, {street}, {city}. W każdej sprawie: {email}, {phone}.\n\nJakie dane\nImię, telefon, e-mail i wiadomość, którą wpisujesz w formularzu. Przy zamówieniu online także samo zamówienie.\n\nPo co\nTylko po to, żeby odpowiedzieć i przygotować to, co zamawiasz. Nie sprzedajemy danych i nie wysyłamy reklam.\n\nKto je widzi\nNasza obsługa i usługi, dzięki którym strona działa: hosting, skrzynka wiadomości, e-mail, Telegram i automatyczne tłumaczenie wiadomości na włoski.\n\nJak długo\nTak długo, jak trzeba do załatwienia sprawy i do spełnienia wymogów prawa.\n\nTwoje prawa (RODO)\nMożesz poprosić o wgląd, poprawienie albo usunięcie danych, pisząc na {email}. Możesz też zwrócić się do włoskiego urzędu ochrony danych (Garante).\n\nCookie i mapa\nZapamiętujemy tylko wybrany język. Bez statystyk i bez reklam. Mapa Google ładuje się dopiero, gdy ją otworzysz.", "Who handles your data\n{company}, {street}, {city}. For any request: {email}, {phone}.\n\nWhich data\nYour name, phone, email and the message you write in the form. If you order online, your order too.\n\nWhy\nOnly to reply to you and prepare what you order. We don't sell data and we don't send ads.\n\nWho sees it\nOur staff and the services that run this site: hosting, message storage, email, Telegram and the automatic translation of messages into Italian.\n\nHow long\nAs long as needed to handle your request and meet legal obligations.\n\nYour rights (GDPR)\nYou can ask to see, correct or delete your data by writing to {email}. You can also contact the Italian data protection authority (Garante).\n\nCookies and map\nWe only remember the language you pick. No statistics, no advertising. Google's map loads only when you open it.", "Quién trata los datos\n{company}, {street}, {city}. Para cualquier solicitud: {email}, {phone}.\n\nQué datos\nNombre, teléfono, email y el mensaje que escribes en el formulario. Si pides online, también tu pedido.\n\nPara qué\nSolo para responderte y preparar lo que pides. No vendemos datos ni enviamos publicidad.\n\nQuién los ve\nNuestro equipo y los servicios que hacen funcionar la web: hosting, archivo de mensajes, email, Telegram y la traducción automática de los mensajes al italiano.\n\nCuánto tiempo\nEl necesario para gestionar tu solicitud y cumplir la ley.\n\nTus derechos (RGPD)\nPuedes pedir ver, corregir o borrar tus datos escribiendo a {email}. También puedes acudir a la autoridad italiana de protección de datos (Garante).\n\nCookies y mapa\nSolo recordamos el idioma que eliges. Sin estadísticas ni publicidad. El mapa de Google se carga cuando lo abres tú.", "Qui traite les données\n{company}, {street}, {city}. Pour toute demande : {email}, {phone}.\n\nQuelles données\nNom, téléphone, email et le message écrit dans le formulaire. En cas de commande en ligne, la commande aussi.\n\nPourquoi\nUniquement pour te répondre et préparer ta commande. On ne vend pas les données et on n'envoie pas de publicité.\n\nQui les voit\nNotre équipe et les services qui font tourner le site : hébergement, messagerie, email, Telegram et la traduction automatique des messages en italien.\n\nCombien de temps\nLe temps de traiter la demande et de respecter la loi.\n\nTes droits (RGPD)\nTu peux demander à voir, corriger ou supprimer tes données en écrivant à {email}. Tu peux aussi saisir l'autorité italienne (Garante).\n\nCookies et carte\nOn retient seulement ta langue. Ni statistiques ni publicité. La carte Google se charge quand tu l'ouvres.", "Wer die Daten verarbeitet\n{company}, {street}, {city}. Für jede Anfrage: {email}, {phone}.\n\nWelche Daten\nName, Telefon, E-Mail und die Nachricht im Formular. Bei Online-Bestellungen auch die Bestellung.\n\nWofür\nNur um dir zu antworten und deine Bestellung zuzubereiten. Wir verkaufen keine Daten und verschicken keine Werbung.\n\nWer sie sieht\nUnser Team und die Dienste, mit denen die Seite läuft: Hosting, Nachrichtenspeicher, E-Mail, Telegram und die automatische Übersetzung der Nachrichten ins Italienische.\n\nWie lange\nSo lange, wie es für deine Anfrage und gesetzliche Pflichten nötig ist.\n\nDeine Rechte (DSGVO)\nDu kannst Auskunft, Korrektur oder Löschung verlangen: {email}. Du kannst dich auch an die italienische Datenschutzbehörde (Garante) wenden.\n\nCookies und Karte\nWir merken uns nur deine Sprache. Keine Statistik, keine Werbung. Die Google-Karte lädt erst, wenn du sie öffnest."), true),
  "legal.terms": e("footer", "Condizioni: titolo", t("Condizioni", "Regulamin", "Terms", "Condiciones", "Conditions", "AGB")),
  "legal.termsText": e("footer", "Condizioni: testo", t("Ordini\nGli ordini online sono per il ritiro in sede. L'ordine è confermato quando la cucina lo accetta: da lì parte il tempo di preparazione.\n\nPrezzi e pagamento\nI prezzi sono in euro, IVA inclusa. Si paga al ritiro, salvo accordi diversi.\n\nModifiche e annullamento\nPuoi cambiare o annullare l'ordine finché la cucina non lo accetta. Dopo, chiamaci subito: {phone}.\n\nAllergie\nAvvisaci prima di ordinare. In cucina non è possibile escludere contaminazioni crociate.\n\nContatti\n{company}, {street}, {city}. {email}, {phone}.", "Zamówienia\nZamówienia online odbiera się w lokalu. Zamówienie jest potwierdzone, gdy przyjmie je kuchnia, i od tej chwili liczy się czas przygotowania.\n\nCeny i płatność\nCeny są w euro i zawierają podatek. Płacisz przy odbiorze, chyba że ustalimy inaczej.\n\nZmiany i anulowanie\nMożesz zmienić albo anulować zamówienie, dopóki kuchnia go nie przyjmie. Potem od razu zadzwoń: {phone}.\n\nAlergie\nPowiedz nam o nich przed zamówieniem. W kuchni nie da się wykluczyć śladowych ilości innych składników.\n\nKontakt\n{company}, {street}, {city}. {email}, {phone}.", "Orders\nOnline orders are for pickup. An order is confirmed when the kitchen accepts it, and preparation time starts then.\n\nPrices and payment\nPrices are in euro, tax included. You pay at pickup unless we agree otherwise.\n\nChanges and cancellation\nYou can change or cancel until the kitchen accepts the order. After that, call us right away: {phone}.\n\nAllergies\nTell us before you order. In our kitchen cross-contamination can't be ruled out.\n\nContact\n{company}, {street}, {city}. {email}, {phone}.", "Pedidos\nLos pedidos online son para recoger. El pedido se confirma cuando la cocina lo acepta, y ahí empieza el tiempo de preparación.\n\nPrecios y pago\nPrecios en euros, impuestos incluidos. Se paga al recoger, salvo acuerdo distinto.\n\nCambios y cancelación\nPuedes cambiar o cancelar hasta que la cocina acepte. Después, llámanos enseguida: {phone}.\n\nAlergias\nAvísanos antes de pedir. En la cocina no se puede excluir la contaminación cruzada.\n\nContacto\n{company}, {street}, {city}. {email}, {phone}.", "Commandes\nLes commandes en ligne sont à retirer sur place. Elles sont confirmées quand la cuisine les accepte : la préparation commence alors.\n\nPrix et paiement\nPrix en euros, taxes comprises. On paie au retrait, sauf accord différent.\n\nModifications et annulation\nTu peux modifier ou annuler tant que la cuisine n'a pas accepté. Ensuite, appelle-nous vite : {phone}.\n\nAllergies\nPréviens-nous avant de commander. En cuisine, la contamination croisée ne peut pas être exclue.\n\nContact\n{company}, {street}, {city}. {email}, {phone}.", "Bestellungen\nOnline-Bestellungen sind zur Abholung. Bestätigt ist eine Bestellung, wenn die Küche sie annimmt; ab dann läuft die Zubereitungszeit.\n\nPreise und Zahlung\nPreise in Euro inklusive Steuer. Bezahlt wird bei Abholung, wenn nichts anderes vereinbart ist.\n\nÄndern und stornieren\nBis die Küche annimmt, kannst du ändern oder stornieren. Danach ruf uns gleich an: {phone}.\n\nAllergien\nSag uns vor der Bestellung Bescheid. In der Küche lassen sich Kreuzkontaminationen nicht ausschließen.\n\nKontakt\n{company}, {street}, {city}. {email}, {phone}."), true),
  "legal.cookies": e("footer", "Cookie: titolo", t("Cookie", "Cookie", "Cookies", "Cookies", "Cookies", "Cookies")),
  "footer.top": e("footer", "Torna su", t("Torna su", "Na górę", "Back to top", "Volver arriba", "Retour en haut", "Nach oben")),
  "footer.by": e("footer", "Firma del sito", t("Sito di", "Strona:", "Site by", "Web de", "Site par", "Website von")),
  "footer.bite": e("footer", "Pizza in fondo (per chi non vede)", t("Dai un morso alla pizza", "Ugryź pizzę", "Take a bite of the pizza", "Dale un mordisco a la pizza", "Croque dans la pizza", "Beiß in die Pizza")),
  /* ── cookies ── */
  "cookies.text": e("misc", "Testo cookie", t("Ricordiamo solo la lingua che scegli. La mappa di Google si carica quando la apri tu.", "Zapamiętujemy tylko wybrany język. Mapa Google ładuje się dopiero, gdy ją otworzysz.", "We only remember the language you pick. Google's map loads only when you open it.", "Solo recordamos el idioma que eliges. El mapa de Google se carga cuando lo abres tú.", "On retient seulement ta langue. La carte Google se charge quand tu l'ouvres.", "Wir merken uns nur deine Sprache. Die Google-Karte lädt erst, wenn du sie öffnest."), true),
  "cookies.ok": e("misc", "Pulsante cookie", t("Va bene", "W porządku", "Got it", "De acuerdo", "D'accord", "Alles klar")),

  /* ── asystent, przycisk na dole, newsletter ── */
  "chat.title": e("chat", "Nome", t("Chiedi a Spabi", "Zapytaj Spabi", "Ask Spabi", "Pregunta a Spabi", "Demande à Spabi", "Frag Spabi")),
  "chat.hello": e("chat", "Saluto", t("Ciao! Dimmi cosa ti va e ti trovo il piatto giusto.", "Cześć! Powiedz, na co masz ochotę, a znajdę Ci danie.", "Hi! Tell me what you fancy and I will find your dish.", "¡Hola! Dime qué te apetece y te encuentro el plato.", "Salut ! Dis-moi ce qui te tente et je te trouve le plat.", "Hallo! Sag mir, worauf du Lust hast, ich finde dein Gericht.")),
  "chat.ph": e("chat", "Campo di scrittura", t("Scrivi qui…", "Napisz tutaj…", "Type here…", "Escribe aquí…", "Écris ici…", "Schreib hier…")),
  "chat.send": e("chat", "Invia", t("Invia", "Wyślij", "Send", "Enviar", "Envoyer", "Senden")),
  "chat.close": e("chat", "Chiudi", t("Chiudi", "Zamknij", "Close", "Cerrar", "Fermer", "Schließen")),
  "chat.q1": e("chat", "Domanda pronta 1", t("Cosa c’è di vegetariano?", "Co macie bez mięsa?", "What is vegetarian?", "¿Qué hay vegetariano?", "Que propose-t-on sans viande ?", "Was gibt es ohne Fleisch?")),
  "chat.q2": e("chat", "Domanda pronta 2", t("Siete aperti adesso?", "Czy teraz jest otwarte?", "Are you open now?", "¿Estáis abiertos ahora?", "C’est ouvert maintenant ?", "Habt ihr jetzt offen?")),
  "chat.q3": e("chat", "Domanda pronta 3", t("Quale pizza mi consigli?", "Jaką pizzę polecasz?", "Which pizza do you suggest?", "¿Qué pizza me aconsejas?", "Quelle pizza me conseilles-tu ?", "Welche Pizza empfiehlst du?")),
  "chat.tips": e("chat", "Interruttore consigli", t("Consigli mentre guardo", "Podpowiedzi, gdy przeglądam", "Tips while I browse", "Consejos mientras miro", "Conseils pendant la visite", "Tipps beim Stöbern")),
  "chat.hide1": e("chat", "Nascondi solo questo", t("Solo questo", "Tylko ten", "Just this one", "Solo este", "Seulement celui-ci", "Nur diesen")),
  "chat.hideAll": e("chat", "Nascondi per sempre", t("Non mostrarne più", "Nie pokazuj więcej", "Don’t show more", "No mostrar más", "Ne plus en afficher", "Keine mehr zeigen")),
  "chat.gate": e("chat", "Richiesta e-mail", t("Continuiamo? Lascia la tua e-mail: così ritrovi questa chat quando torni.", "Piszemy dalej? Podaj e-mail, a znajdziesz tę rozmowę, gdy wrócisz.", "Shall we go on? Leave your email and you’ll find this chat when you return.", "¿Seguimos? Deja tu correo y encontrarás este chat cuando vuelvas.", "On continue ? Laisse ton e-mail et tu retrouveras cette conversation à ton retour.", "Weiter? Gib deine E-Mail an, dann findest du diesen Chat wieder.")),
  "chat.mail": e("chat", "Campo e-mail", t("La tua e-mail", "Twój e-mail", "Your email", "Tu correo", "Ton e-mail", "Deine E-Mail")),
  "chat.mailBad": e("chat", "E-mail non valida", t("Controlla l’indirizzo e-mail.", "Sprawdź adres e-mail.", "Check the email address.", "Revisa el correo.", "Vérifie l’adresse e-mail.", "Prüf die E-Mail-Adresse.")),
  "chat.code": e("chat", "Codice inviato", t("Ti ho mandato un codice a {e}", "Kod wysłany na {e}", "I sent a code to {e}", "Te envié un código a {e}", "J’ai envoyé un code à {e}", "Code gesendet an {e}")),
  "chat.codeBad": e("chat", "Codice sbagliato", t("Codice sbagliato, riprova.", "Zły kod, spróbuj jeszcze raz.", "Wrong code, try again.", "Código incorrecto, prueba otra vez.", "Code incorrect, réessaie.", "Falscher Code, versuch es noch mal.")),
  "chat.codeDemo": e("chat", "Avviso demo", t("Versione demo, qui non parte nessuna e-mail. Codice: {c}", "Wersja demo, e-mail nie wychodzi. Kod: {c}", "Demo version, no email is sent. Code: {c}", "Versión demo, no se envía correo. Código: {c}", "Version démo, aucun e-mail n’est envoyé. Code : {c}", "Demoversion, es geht keine E-Mail raus. Code: {c}")),
  "chat.other": e("chat", "Cambia e-mail", t("Cambia e-mail", "Zmień e-mail", "Change email", "Cambiar correo", "Changer d’e-mail", "E-Mail ändern")),
  "chat.back": e("chat", "Bentornato", t("Eccoci di nuovo! La chat riprende da qui.", "Znowu razem! Rozmowa trwa dalej.", "Welcome back! The chat goes on from here.", "¡Aquí otra vez! El chat sigue desde aquí.", "Te revoilà ! La conversation reprend ici.", "Schön, dass du wieder da bist! Weiter geht’s.")),
  "chat.done": e("chat", "E-mail confermata", t("Perfetto, continuiamo!", "Super, piszemy dalej!", "Great, let’s go on!", "¡Perfecto, seguimos!", "Parfait, on continue !", "Super, weiter geht’s!")),
  "chat.staff": e("chat", "Risponde il locale", t("Risponde Spabi Next", "Odpisuje Spabi Next", "Spabi Next is replying", "Responde Spabi Next", "Spabi Next répond", "Spabi Next antwortet")),
  "chat.err": e("chat", "Errore", t("Non riesco a rispondere adesso. Riprova o chiamaci.", "Nie mogę teraz odpisać. Spróbuj jeszcze raz albo zadzwoń.", "I can’t reply right now. Try again or call us.", "Ahora no puedo responder. Inténtalo otra vez o llámanos.", "Je ne peux pas répondre pour l’instant. Réessaie ou appelle-nous.", "Ich kann gerade nicht antworten. Versuch es noch mal oder ruf uns an.")),
  "chat.limit": e("chat", "Troppi messaggi", t("Per oggi abbiamo chiacchierato tanto! Per altro chiamaci.", "Dużo dziś pogadaliśmy! W razie pytań zadzwoń.", "We’ve talked a lot today! For anything else, call us.", "¡Hoy hemos hablado mucho! Para lo demás, llámanos.", "On a beaucoup discuté aujourd’hui ! Pour le reste, appelle-nous.", "Wir haben heute viel geplaudert! Ruf uns gern an.")),
  "chat.note": e("chat", "Nota sotto il campo", t("Risponde un assistente AI. Per le allergie chiedi sempre al personale.", "Odpowiada asystent AI. O alergie zawsze pytaj obsługę.", "An AI assistant replies. For allergies always ask the staff.", "Responde un asistente de IA. Para alergias pregunta siempre al personal.", "Un assistant IA répond. Pour les allergies, demande toujours au personnel.", "Hier antwortet eine KI. Bei Allergien frag immer das Personal.")),
  "chat.n.story": e("chat", "Nuvoletta: benvenuti", t("Prima volta da noi? Ti racconto il locale.", "Pierwszy raz u nas? Opowiem Ci o lokalu.", "First time here? Let me tell you about the place.", "¿Primera vez aquí? Te cuento el local.", "Première visite ? Je te présente le lieu.", "Zum ersten Mal hier? Ich erzähl dir vom Lokal.")),
  "chat.n.menu": e("chat", "Nuvoletta: menù", t("Indeciso? Dimmi cosa ti piace e scelgo io.", "Nie wiesz co wybrać? Powiedz co lubisz, a doradzę.", "Can’t decide? Tell me what you like and I’ll pick.", "¿No te decides? Dime qué te gusta y elijo yo.", "Tu hésites ? Dis-moi ce que tu aimes et je choisis.", "Unentschlossen? Sag, was du magst, ich such aus.")),
  "chat.n.menu2": e("chat", "Nuvoletta: allergie", t("Allergie o intolleranze? Ti mostro i piatti adatti.", "Alergia albo nietolerancja? Pokażę dania dla Ciebie.", "Allergies or intolerances? I’ll show you what fits.", "¿Alergias o intolerancias? Te enseño los platos aptos.", "Allergies ou intolérances ? Je te montre les plats adaptés.", "Allergien oder Unverträglichkeiten? Ich zeig dir, was passt.")),
  "chat.n.fame": e("chat", "Nuvoletta: fame", t("Quante persone siete? Ti preparo la lista.", "Ile Was jest? Ułożę Wam zamówienie.", "How many are you? I’ll put a list together.", "¿Cuántos sois? Os preparo la lista.", "Vous êtes combien ? Je vous prépare la liste.", "Wie viele seid ihr? Ich stelle euch was zusammen.")),
  "chat.n.contatti": e("chat", "Nuvoletta: contatti", t("Forse so già rispondere: chiedi pure.", "Może od razu odpowiem, zapytaj.", "I may already know the answer, just ask.", "Quizá ya sé la respuesta, pregunta.", "Je connais peut-être la réponse, demande.", "Vielleicht weiß ich es schon, frag einfach.")),
  "chat.n.dove": e("chat", "Nuvoletta: dove siamo", t("Ti spiego come arrivare da noi?", "Powiedzieć Ci, jak do nas trafić?", "Shall I tell you how to reach us?", "¿Te cuento cómo llegar?", "Je t’explique comment venir ?", "Soll ich dir den Weg erklären?")),
  "cta.menu": e("cta", "Vai al menù", t("Vedi il menù", "Zobacz menu", "See the menu", "Ver el menú", "Voir le menu", "Zur Karte")),
  "cta.call": e("cta", "Chiama", t("Chiama e ordina", "Zadzwoń i zamów", "Call and order", "Llama y pide", "Appeler et commander", "Anrufen und bestellen")),
  "cta.table": e("cta", "Chiama dal pannello fame", t("Ordina al telefono", "Zamów przez telefon", "Order by phone", "Pide por teléfono", "Commander par téléphone", "Telefonisch bestellen")),
  "cta.go": e("cta", "Indicazioni", t("Portami lì", "Prowadź mnie", "Take me there", "Llévame", "Y aller", "Bring mich hin")),
  "cta.write": e("cta", "Scrivici", t("Scrivici", "Napisz do nas", "Write to us", "Escríbenos", "Écris-nous", "Schreib uns")),
  "news.title": e("news", "Titolo", t("Novità a tavola", "Co nowego na stole", "News at the table", "Novedades en la mesa", "Du nouveau à table", "Neues am Tisch")),
  "news.sub": e("news", "Sottotitolo", t("Scegli cosa vuoi sapere. Poche e-mail, solo buone.", "Wybierz, o czym pisać. Rzadko i tylko o smacznym.", "Pick what you want to hear. Few emails, only tasty ones.", "Elige qué quieres saber. Pocos correos, solo ricos.", "Choisis ce qui t’intéresse. Peu d’e-mails, que du bon.", "Wähl aus, was dich interessiert. Selten, aber lecker.")),
  "news.t.new": e("news", "Tema: piatti nuovi", t("Piatti nuovi", "Nowe dania", "New dishes", "Platos nuevos", "Nouveaux plats", "Neue Gerichte")),
  "news.t.offer": e("news", "Tema: offerte", t("Offerte", "Okazje", "Offers", "Ofertas", "Offres", "Angebote")),
  "news.t.event": e("news", "Tema: serate", t("Serate ed eventi", "Wieczory i wydarzenia", "Nights and events", "Noches y eventos", "Soirées et événements", "Abende und Events")),
  "news.t.hours": e("news", "Tema: orari", t("Orari e chiusure", "Godziny i przerwy", "Hours and closures", "Horarios y cierres", "Horaires et fermetures", "Zeiten und Pausen")),
  "news.go": e("news", "Pulsante", t("Avvisami", "Dawajcie znać", "Keep me posted", "Avísame", "Préviens-moi", "Sag mir Bescheid")),
  "news.ok": e("news", "Iscritto", t("Ci siamo! Ti scriviamo solo di questo.", "Gotowe! Piszemy tylko o tym.", "All set! We’ll only write about this.", "¡Listo! Solo te escribiremos de esto.", "C’est fait ! On t’écrit seulement pour ça.", "Fertig! Wir schreiben dir nur dazu.")),
  "news.save": e("news", "Salva", t("Salva", "Zapisz", "Save", "Guardar", "Enregistrer", "Speichern")),
  "news.saved": e("news", "Salvato", t("Salvato", "Zapisane", "Saved", "Guardado", "Enregistré", "Gespeichert")),
  "news.stop": e("news", "Disiscrizione", t("Non voglio più e-mail", "Nie chcę już e-maili", "No more emails please", "No quiero más correos", "Je ne veux plus d’e-mails", "Keine E-Mails mehr")),
  "news.stopped": e("news", "Disiscritto", t("Fatto, non ti scriviamo più.", "Gotowe, już nie piszemy.", "Done, we won’t write again.", "Hecho, ya no te escribimos.", "C’est fait, on ne t’écrit plus.", "Erledigt, wir schreiben nicht mehr.")),
  "news.again": e("news", "Ripensamento", t("Ci ho ripensato", "Jednak chcę", "I changed my mind", "Me lo he pensado", "J’ai changé d’avis", "Ich hab’s mir anders überlegt")),
  "news.pick": e("news", "Scegli almeno un tema", t("Scegli almeno un argomento.", "Wybierz przynajmniej jeden temat.", "Pick at least one topic.", "Elige al menos un tema.", "Choisis au moins un sujet.", "Wähl mindestens ein Thema.")),
  "menu.f.new": e("menu", "Filtro novità", t("Novità", "Nowości", "New", "Novedades", "Nouveautés", "Neu")),
  "menu.f.offer": e("menu", "Filtro offerte", t("Offerte", "Okazje", "Offers", "Ofertas", "Offres", "Angebote")),
} satisfies Record<string, TextEntry>;

export type TextKey = keyof typeof TEXTS;
