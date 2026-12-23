import type { Locale } from "@/i18n/config";

// ============================================================
// Treści informacyjne z karty drukowanej „Menù Spabi Next 2026":
//  • list „Gentili Clienti" (str. 2),
//  • słowniczek terminów (Pizza Bianca / Rossa / Schiacciatina / Focaccia),
//  • 10 wskazówek ułatwiających zamówienie,
//  • coperto e servizio,
//  • noty do tabeli alergenów (A / B + zastrzeżenie),
//  • „Piatti della Settimana".
// Wszystko w 6 językach strony (it, pl, en, es, fr, de).
// Nazwy alergenów 1–14 są w src/lib/allergens.ts (ALLERGEN_NAMES).
// ============================================================

export type Term = { label: string; desc: string };

export type MenuInfo = {
  /** nagłówek sekcji na stronie */
  sectionTitle: string;
  sectionKicker: string;
  toggleOpen: string;
  toggleClose: string;

  welcomeTitle: string;
  welcome: [string, string];

  termsTitle: string;
  terms: Term[];

  /** darmowe Wi-Fi z karty (str. 2) — etykiety + okno z kodem QR i hasłem */
  wifiLabel: string;
  wifiNetworkLabel: string;
  wifiPasswordLabel: string;
  wifiConnect: string;
  wifiScanHint: string;
  wifiCopy: string;
  wifiCopied: string;
  wifiOpenSettings: string;
  wifiManualHint: string;

  tipsTitle: string;
  tips: string[];

  coperto: string;
  buonAppetito: string;

  allergensTitle: string;
  allergensIntro: string;
  notesLabel: string;
  noteA: string;
  noteB: string;
  noteDisclaimer: string;

  weeklyTitle: string;
  weeklyText: string;

  reservation: string;
};

export const MENU_INFO: Record<Locale, MenuInfo> = {
  it: {
    sectionTitle: "Informazioni utili",
    sectionKicker: "Prima di ordinare",
    toggleOpen: "Leggi tutto",
    toggleClose: "Chiudi",
    welcomeTitle: "Gentili Clienti",
    welcome: [
      "Vi ringraziamo per la visita: onorando questa fiducia faremo di tutto per rendere unica e speciale questa esperienza, affinché la vostra soddisfazione si traduca nel nostro più grande successo.",
      "Lavoriamo con preparazioni giornaliere per garantire sempre la massima qualità e freschezza di ogni alimento, privilegiando quando possibile ingredienti freschi e di stagione; in alternativa utilizziamo materie prime selezionate di alta qualità, certificate e tracciabili.",
    ],
    wifiLabel: "Wi-Fi gratuito",
    wifiNetworkLabel: "Rete",
    wifiPasswordLabel: "Password",
    wifiConnect: "Connetti",
    wifiScanHint:
      "Inquadra il codice con la fotocamera del telefono: ti collegherai alla rete senza digitare nulla.",
    wifiCopy: "Copia la password",
    wifiCopied: "Password copiata",
    wifiOpenSettings: "Apri le impostazioni Wi-Fi",
    wifiManualHint:
      "Oppure scegli la rete SPABIFREELINE nelle impostazioni del telefono e incolla la password.",
    termsTitle: "Per agevolare l'ordine — termini utili",
    terms: [
      { label: "Pizza Bianca", desc: "base pizza con mozzarella" },
      { label: "Pizza Rossa", desc: "base pizza con pomodoro" },
      { label: "Schiacciatina", desc: "base pizza, olio E.V.O., sale, origano" },
      { label: "Focaccia", desc: "panino tondo con impasto pizza" },
    ],
    tipsTitle: "Consigli utili",
    tips: [
      "Sulla pizza specificare se la mozzarella di bufala, la stracciatella o la burrata si preferiscono in aggiunta o in sostituzione di quella standard e se non diversamente richiesto vengono intese fuori cottura.",
      "La mozzarella senza lattosio, quando richiesta, sostituisce di base quella standard.",
      "Le pizze e le focacce sono cotte nel forno a legna secondo i parametri standard; diversamente, specificare in fase d'ordine la vostra preferenza di cottura.",
      "Nel caso di esigenze speciali o per i bambini, richiedere al momento dell'ordine il taglio della pizza.",
      "Per le richieste fuori menù si prega di specificare ogni singolo ingrediente.",
      "Le salse desiderate all'interno delle focacce vanno comunicate al momento dell'ordine.",
      "Per le carni si raccomanda di segnalare la cottura gradita durante l'ordine; diversamente verranno servite con il grado di cottura standard rispetto alle specifiche del tipo.",
      "Le carni vengono servite di base già condite con olio E.V.O. emulsionato all'aglio e prezzemolo (specificare nel caso di «non condimento»).",
      "Per altre eventuali curiosità e richieste, i nostri collaboratori di sala saranno ben lieti di fornirvi tutta l'assistenza necessaria.",
      "Nel caso di intolleranze e/o allergie alimentari (vedi tabella allergeni), siamo preparati per accompagnarvi al meglio verso le vostre scelte in totale sicurezza.",
    ],
    coperto: "Coperto e servizio € 2,00 / persona",
    buonAppetito: "…Buon appetito!!!",
    allergensTitle: "Tabella allergeni",
    allergensIntro:
      "Ai sensi del Reg. UE 1169/2011 — i numeri tra parentesi accanto a ogni piatto indicano gli allergeni presenti. L'asterisco (*) segnala i prodotti congelati o surgelati all'origine.",
    notesLabel: "Note",
    noteA: "Le fritture vengono preparate in più friggitrici con costanti cambi d'olio.",
    noteB: "Le pizze senza glutine per celiaci vengono cotte in forno condiviso con teglie monouso.",
    noteDisclaimer: "(non è comunque possibile escludere contaminazioni crociate)",
    weeklyTitle: "Piatti della Settimana",
    weeklyText:
      "I nostri collaboratori di sala avranno il piacere di proporvi le specialità fuori menù della settimana.",
    reservation: "È gradita la prenotazione per i tavoli.",
  },

  pl: {
    sectionTitle: "Informacje praktyczne",
    sectionKicker: "Zanim zamówisz",
    toggleOpen: "Czytaj całość",
    toggleClose: "Zwiń",
    welcomeTitle: "Drodzy Goście",
    welcome: [
      "Dziękujemy za wizytę: doceniając to zaufanie, zrobimy wszystko, aby ta wizyta była wyjątkowa — Wasze zadowolenie jest naszym największym sukcesem.",
      "Pracujemy na świeżo, przygotowując dania każdego dnia, aby zapewnić najwyższą jakość i świeżość; wybieramy produkty sezonowe, a gdy to niemożliwe — starannie wyselekcjonowane surowce wysokiej jakości, certyfikowane i z pełną identyfikowalnością pochodzenia.",
    ],
    wifiLabel: "Darmowe Wi-Fi",
    wifiNetworkLabel: "Sieć",
    wifiPasswordLabel: "Hasło",
    wifiConnect: "Połącz",
    wifiScanHint:
      "Skieruj kamerę telefonu na kod — połączysz się z siecią bez wpisywania czegokolwiek.",
    wifiCopy: "Skopiuj hasło",
    wifiCopied: "Hasło skopiowane",
    wifiOpenSettings: "Otwórz ustawienia Wi-Fi",
    wifiManualHint:
      "Albo wybierz sieć SPABIFREELINE w ustawieniach telefonu i wklej hasło.",
    termsTitle: "Aby ułatwić zamówienie — słowniczek",
    terms: [
      { label: "Pizza Bianca", desc: "spód pizzy z mozzarellą (bez sosu)" },
      { label: "Pizza Rossa", desc: "spód pizzy z sosem pomidorowym" },
      { label: "Schiacciatina", desc: "spód pizzy, oliwa extra vergine, sól, oregano" },
      { label: "Focaccia", desc: "okrągła kanapka z ciasta do pizzy" },
    ],
    tipsTitle: "Dobre rady",
    tips: [
      "Przy pizzy prosimy zaznaczyć, czy mozzarella bawola, stracciatella lub burrata mają być dodatkiem, czy zamiennikiem mozzarelli standardowej — jeśli nie zaznaczono inaczej, dodajemy je po upieczeniu.",
      "Mozzarella bez laktozy, na życzenie, zastępuje standardową.",
      "Pizze i focacce pieczemy w piecu opalanym drewnem według standardowych parametrów; jeśli wolisz inaczej, podaj preferencje przy zamówieniu.",
      "W razie szczególnych potrzeb lub dla dzieci prosimy zamówić pokrojenie pizzy.",
      "Przy zamówieniach spoza karty prosimy wymienić każdy pojedynczy składnik.",
      "Sosy do wnętrza focacci prosimy podać przy składaniu zamówienia.",
      "Przy mięsach prosimy podać pożądany stopień wysmażenia; w innym wypadku podamy je wysmażone standardowo dla danego rodzaju.",
      "Mięsa podajemy domyślnie z oliwą extra vergine emulgowaną z czosnkiem i pietruszką (prosimy zaznaczyć, jeśli bez okrasy).",
      "W razie innych pytań i próśb nasza obsługa sali chętnie służy pomocą.",
      "W przypadku nietolerancji i/lub alergii pokarmowych (patrz tabela alergenów) jesteśmy przygotowani, aby bezpiecznie pomóc Wam w wyborze.",
    ],
    coperto: "Nakrycie i serwis € 2,00 / osobę",
    buonAppetito: "…Smacznego!!!",
    allergensTitle: "Tabela alergenów",
    allergensIntro:
      "Zgodnie z Rozp. UE 1169/2011 — liczby w nawiasach przy każdym daniu wskazują obecne alergeny. Gwiazdka (*) oznacza produkty mrożone lub głęboko mrożone u źródła.",
    notesLabel: "Uwagi",
    noteA: "Potrawy smażone przygotowujemy w kilku frytkownicach, ze stałą wymianą oleju.",
    noteB: "Pizze bezglutenowe dla celiaków pieczemy we wspólnym piecu, na jednorazowych blachach.",
    noteDisclaimer: "(nie można jednak całkowicie wykluczyć zanieczyszczeń krzyżowych)",
    weeklyTitle: "Dania Tygodnia",
    weeklyText:
      "Nasza obsługa sali z przyjemnością zaproponuje Wam specjalności tygodnia spoza karty.",
    reservation: "Rezerwacja stolików mile widziana.",
  },

  en: {
    sectionTitle: "Useful information",
    sectionKicker: "Before you order",
    toggleOpen: "Read all",
    toggleClose: "Close",
    welcomeTitle: "Dear Guests",
    welcome: [
      "Thank you for visiting us: honouring your trust, we will do everything to make this experience unique and special, so that your satisfaction becomes our greatest success.",
      "We cook fresh every day to guarantee the highest quality and freshness of every dish, favouring fresh, seasonal ingredients whenever possible; otherwise we use selected high-quality raw materials, certified and fully traceable.",
    ],
    wifiLabel: "Free Wi-Fi",
    wifiNetworkLabel: "Network",
    wifiPasswordLabel: "Password",
    wifiConnect: "Connect",
    wifiScanHint:
      "Point your phone camera at the code — you'll join the network without typing anything.",
    wifiCopy: "Copy the password",
    wifiCopied: "Password copied",
    wifiOpenSettings: "Open Wi-Fi settings",
    wifiManualHint:
      "Or pick the SPABIFREELINE network in your phone settings and paste the password.",
    termsTitle: "To make ordering easier — useful terms",
    terms: [
      { label: "Pizza Bianca", desc: "pizza base with mozzarella (no sauce)" },
      { label: "Pizza Rossa", desc: "pizza base with tomato sauce" },
      { label: "Schiacciatina", desc: "pizza base, E.V.O. oil, salt, oregano" },
      { label: "Focaccia", desc: "round sandwich made with pizza dough" },
    ],
    tipsTitle: "Useful tips",
    tips: [
      "On pizza, please tell us whether buffalo mozzarella, stracciatella or burrata should be added to or replace the standard mozzarella — unless stated otherwise, they are added after baking.",
      "Lactose-free mozzarella, when requested, replaces the standard one by default.",
      "Pizzas and focaccias are baked in our wood-fired oven to standard settings; if you prefer otherwise, please say so when ordering.",
      "For special needs or for children, please ask for the pizza to be sliced when ordering.",
      "For off-menu requests, please specify every single ingredient.",
      "Any sauces you would like inside your focaccia must be requested when ordering.",
      "For meats, please state your preferred doneness when ordering; otherwise they are served at the standard doneness for that cut.",
      "Meats are served dressed with E.V.O. oil emulsified with garlic and parsley (please say so if you prefer them undressed).",
      "For any other questions or requests, our floor staff will be glad to assist you.",
      "In case of food intolerances and/or allergies (see the allergen table), we are prepared to guide you safely through your choices.",
    ],
    coperto: "Cover and service € 2.00 per person",
    buonAppetito: "…Enjoy your meal!!!",
    allergensTitle: "Allergen table",
    allergensIntro:
      "Under EU Reg. 1169/2011 — the numbers in brackets next to each dish indicate the allergens it contains. An asterisk (*) marks products frozen or deep-frozen at source.",
    notesLabel: "Notes",
    noteA: "Fried food is prepared in several fryers with constant oil changes.",
    noteB: "Gluten-free pizzas for coeliacs are baked in a shared oven using single-use trays.",
    noteDisclaimer: "(cross-contamination can nevertheless not be ruled out)",
    weeklyTitle: "Dishes of the Week",
    weeklyText: "Our floor staff will be delighted to suggest this week's off-menu specials.",
    reservation: "Table reservations are welcome.",
  },

  es: {
    sectionTitle: "Información útil",
    sectionKicker: "Antes de pedir",
    toggleOpen: "Leer todo",
    toggleClose: "Cerrar",
    welcomeTitle: "Estimados Clientes",
    welcome: [
      "Gracias por su visita: honrando esta confianza haremos todo lo posible para que esta experiencia sea única y especial, para que su satisfacción se traduzca en nuestro mayor éxito.",
      "Trabajamos con preparaciones diarias para garantizar siempre la máxima calidad y frescura de cada alimento, privilegiando cuando es posible ingredientes frescos y de temporada; en su defecto utilizamos materias primas seleccionadas de alta calidad, certificadas y trazables.",
    ],
    wifiLabel: "Wi-Fi gratis",
    wifiNetworkLabel: "Red",
    wifiPasswordLabel: "Contraseña",
    wifiConnect: "Conectar",
    wifiScanHint:
      "Enfoca el código con la cámara del móvil: te conectarás a la red sin escribir nada.",
    wifiCopy: "Copiar la contraseña",
    wifiCopied: "Contraseña copiada",
    wifiOpenSettings: "Abrir ajustes de Wi-Fi",
    wifiManualHint:
      "O elige la red SPABIFREELINE en los ajustes del móvil y pega la contraseña.",
    termsTitle: "Para facilitar el pedido — términos útiles",
    terms: [
      { label: "Pizza Bianca", desc: "base de pizza con mozzarella (sin salsa)" },
      { label: "Pizza Rossa", desc: "base de pizza con salsa de tomate" },
      { label: "Schiacciatina", desc: "base de pizza, aceite AOVE, sal, orégano" },
      { label: "Focaccia", desc: "bocadillo redondo con masa de pizza" },
    ],
    tipsTitle: "Consejos útiles",
    tips: [
      "En la pizza, indique si la mozzarella de búfala, la stracciatella o la burrata se desean como añadido o en sustitución de la estándar; salvo indicación contraria se añaden después del horneado.",
      "La mozzarella sin lactosa, cuando se solicita, sustituye por defecto a la estándar.",
      "Las pizzas y focaccias se cuecen en horno de leña según los parámetros estándar; si prefiere otra cocción, indíquelo al pedir.",
      "En caso de necesidades especiales o para los niños, solicite el corte de la pizza al hacer el pedido.",
      "Para peticiones fuera de carta, rogamos especificar cada ingrediente.",
      "Las salsas que desee dentro de las focaccias deben indicarse al hacer el pedido.",
      "Para las carnes se recomienda indicar el punto de cocción deseado; de lo contrario se servirán en el punto estándar según el tipo de corte.",
      "Las carnes se sirven de base aliñadas con aceite AOVE emulsionado con ajo y perejil (indique «sin aliño» si lo prefiere).",
      "Para cualquier otra curiosidad o petición, nuestro personal de sala estará encantado de ayudarle.",
      "En caso de intolerancias y/o alergias alimentarias (véase la tabla de alérgenos), estamos preparados para acompañarle en sus elecciones con total seguridad.",
    ],
    coperto: "Cubierto y servicio € 2,00 por persona",
    buonAppetito: "…¡¡¡Buen provecho!!!",
    allergensTitle: "Tabla de alérgenos",
    allergensIntro:
      "Según el Reg. UE 1169/2011 — los números entre paréntesis junto a cada plato indican los alérgenos presentes. El asterisco (*) señala los productos congelados o ultracongelados en origen.",
    notesLabel: "Notas",
    noteA: "Las frituras se preparan en varias freidoras con cambios constantes de aceite.",
    noteB: "Las pizzas sin gluten para celíacos se cuecen en horno compartido con bandejas de un solo uso.",
    noteDisclaimer: "(no obstante, no es posible excluir contaminaciones cruzadas)",
    weeklyTitle: "Platos de la Semana",
    weeklyText:
      "Nuestro personal de sala tendrá el placer de proponerle las especialidades fuera de carta de la semana.",
    reservation: "Se agradece la reserva de mesa.",
  },

  fr: {
    sectionTitle: "Informations utiles",
    sectionKicker: "Avant de commander",
    toggleOpen: "Tout lire",
    toggleClose: "Fermer",
    welcomeTitle: "Chers Clients",
    welcome: [
      "Merci de votre visite : pour honorer cette confiance, nous ferons tout pour rendre cette expérience unique et spéciale, afin que votre satisfaction devienne notre plus grande réussite.",
      "Nous travaillons avec des préparations quotidiennes afin de garantir toujours la meilleure qualité et fraîcheur de chaque aliment, en privilégiant lorsque c'est possible des ingrédients frais et de saison ; à défaut, nous utilisons des matières premières sélectionnées de haute qualité, certifiées et traçables.",
    ],
    wifiLabel: "Wi-Fi gratuit",
    wifiNetworkLabel: "Réseau",
    wifiPasswordLabel: "Mot de passe",
    wifiConnect: "Se connecter",
    wifiScanHint:
      "Visez le code avec l'appareil photo du téléphone : vous rejoindrez le réseau sans rien saisir.",
    wifiCopy: "Copier le mot de passe",
    wifiCopied: "Mot de passe copié",
    wifiOpenSettings: "Ouvrir les réglages Wi-Fi",
    wifiManualHint:
      "Ou choisissez le réseau SPABIFREELINE dans les réglages du téléphone et collez le mot de passe.",
    termsTitle: "Pour faciliter la commande — termes utiles",
    terms: [
      { label: "Pizza Bianca", desc: "base de pizza à la mozzarella (sans sauce)" },
      { label: "Pizza Rossa", desc: "base de pizza à la sauce tomate" },
      { label: "Schiacciatina", desc: "base de pizza, huile d'olive vierge extra, sel, origan" },
      { label: "Focaccia", desc: "sandwich rond à la pâte à pizza" },
    ],
    tipsTitle: "Conseils utiles",
    tips: [
      "Sur la pizza, précisez si la mozzarella de bufflonne, la stracciatella ou la burrata sont souhaitées en supplément ou en remplacement de la mozzarella standard ; sauf demande contraire, elles sont ajoutées après cuisson.",
      "La mozzarella sans lactose, sur demande, remplace par défaut la mozzarella standard.",
      "Les pizzas et les focaccias sont cuites au feu de bois selon les paramètres standard ; si vous préférez une autre cuisson, précisez-le à la commande.",
      "En cas de besoins particuliers ou pour les enfants, demandez la découpe de la pizza au moment de la commande.",
      "Pour les demandes hors carte, merci de préciser chaque ingrédient.",
      "Les sauces souhaitées à l'intérieur des focaccias doivent être indiquées à la commande.",
      "Pour les viandes, merci d'indiquer la cuisson souhaitée lors de la commande ; à défaut, elles seront servies à la cuisson standard du morceau.",
      "Les viandes sont servies assaisonnées d'huile d'olive vierge extra à l'ail et au persil (précisez «sans assaisonnement» si vous préférez).",
      "Pour toute autre question ou demande, notre personnel de salle se fera un plaisir de vous aider.",
      "En cas d'intolérances et/ou d'allergies alimentaires (voir le tableau des allergènes), nous sommes préparés à vous guider en toute sécurité dans vos choix.",
    ],
    coperto: "Couvert et service € 2,00 par personne",
    buonAppetito: "…Bon appétit !!!",
    allergensTitle: "Tableau des allergènes",
    allergensIntro:
      "Conformément au règl. UE 1169/2011 — les numéros entre parenthèses à côté de chaque plat indiquent les allergènes présents. L'astérisque (*) signale les produits congelés ou surgelés à l'origine.",
    notesLabel: "Notes",
    noteA: "Les fritures sont préparées dans plusieurs friteuses avec des changements d'huile constants.",
    noteB: "Les pizzas sans gluten pour cœliaques sont cuites dans un four partagé, sur des plaques à usage unique.",
    noteDisclaimer: "(il n'est toutefois pas possible d'exclure les contaminations croisées)",
    weeklyTitle: "Plats de la Semaine",
    weeklyText:
      "Notre personnel de salle aura le plaisir de vous proposer les spécialités hors carte de la semaine.",
    reservation: "La réservation des tables est appréciée.",
  },

  de: {
    sectionTitle: "Nützliche Informationen",
    sectionKicker: "Vor der Bestellung",
    toggleOpen: "Alles lesen",
    toggleClose: "Schließen",
    welcomeTitle: "Liebe Gäste",
    welcome: [
      "Danke für Ihren Besuch: Um dieses Vertrauen zu ehren, tun wir alles, damit dieser Besuch einzigartig und besonders wird — Ihre Zufriedenheit ist unser größter Erfolg.",
      "Wir bereiten täglich frisch zu, um stets höchste Qualität und Frische zu garantieren, und bevorzugen wann immer möglich frische, saisonale Zutaten; andernfalls verwenden wir ausgewählte, zertifizierte und rückverfolgbare Rohstoffe von hoher Qualität.",
    ],
    wifiLabel: "Kostenloses WLAN",
    wifiNetworkLabel: "Netzwerk",
    wifiPasswordLabel: "Passwort",
    wifiConnect: "Verbinden",
    wifiScanHint:
      "Richte die Handykamera auf den Code — du verbindest dich mit dem Netzwerk, ohne etwas zu tippen.",
    wifiCopy: "Passwort kopieren",
    wifiCopied: "Passwort kopiert",
    wifiOpenSettings: "WLAN-Einstellungen öffnen",
    wifiManualHint:
      "Oder wähle das Netzwerk SPABIFREELINE in den Handy-Einstellungen und füge das Passwort ein.",
    termsTitle: "Damit das Bestellen leichter fällt — kleine Begriffskunde",
    terms: [
      { label: "Pizza Bianca", desc: "Pizzaboden mit Mozzarella (ohne Sauce)" },
      { label: "Pizza Rossa", desc: "Pizzaboden mit Tomatensauce" },
      { label: "Schiacciatina", desc: "Pizzaboden, natives Olivenöl extra, Salz, Oregano" },
      { label: "Focaccia", desc: "rundes Sandwich aus Pizzateig" },
    ],
    tipsTitle: "Nützliche Hinweise",
    tips: [
      "Bitte geben Sie bei der Pizza an, ob Büffelmozzarella, Stracciatella oder Burrata zusätzlich oder anstelle des Standard-Mozzarellas gewünscht sind — ohne anderslautende Angabe kommen sie nach dem Backen auf die Pizza.",
      "Laktosefreier Mozzarella ersetzt auf Wunsch standardmäßig den normalen Mozzarella.",
      "Pizzen und Focaccias backen wir im Holzofen nach Standardparametern; wünschen Sie es anders, sagen Sie es bitte bei der Bestellung.",
      "Bei besonderen Bedürfnissen oder für Kinder bitten wir, das Schneiden der Pizza bei der Bestellung zu wünschen.",
      "Für Wünsche außerhalb der Karte geben Sie bitte jede einzelne Zutat an.",
      "Gewünschte Saucen in der Focaccia bitte bei der Bestellung angeben.",
      "Bei Fleisch bitte den gewünschten Garpunkt bei der Bestellung nennen; sonst servieren wir es im für das Stück üblichen Garpunkt.",
      "Fleisch wird standardmäßig mit Knoblauch-Petersilien-Olivenöl serviert (bitte «ohne Würzung» angeben, falls gewünscht).",
      "Für alle weiteren Fragen und Wünsche hilft Ihnen unser Servicepersonal gerne weiter.",
      "Bei Unverträglichkeiten und/oder Lebensmittelallergien (siehe Allergentabelle) begleiten wir Sie gerne sicher durch Ihre Auswahl.",
    ],
    coperto: "Gedeck und Service € 2,00 pro Person",
    buonAppetito: "…Guten Appetit!!!",
    allergensTitle: "Allergen\u00ADtabelle",
    allergensIntro:
      "Gemäß EU-VO 1169/2011 — die Zahlen in Klammern neben jedem Gericht geben die enthaltenen Allergene an. Ein Sternchen (*) kennzeichnet am Ursprung gefrorene oder tiefgefrorene Produkte.",
    notesLabel: "Hinweise",
    noteA: "Frittiertes wird in mehreren Fritteusen mit ständigem Ölwechsel zubereitet.",
    noteB: "Glutenfreie Pizzen für Zöliakiebetroffene werden im gemeinsamen Ofen auf Einwegblechen gebacken.",
    noteDisclaimer: "(Kreuzkontaminationen lassen sich dennoch nicht ausschließen)",
    weeklyTitle: "Gerichte der Woche",
    weeklyText:
      "Unser Servicepersonal schlägt Ihnen gerne die Spezialitäten der Woche außerhalb der Karte vor.",
    reservation: "Tischreservierungen sind willkommen.",
  },
};
