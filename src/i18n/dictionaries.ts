import type { Locale } from "./config";

/**
 * Teksty modułu zamówień („Ordina & Ritira") i wyszukiwarki.
 * Reszta strony: src/content/registry.ts. Wszystko da się zmienić w /admin → Sito → Testi.
 */
export interface Dict {
  menuUx: { categories: string; search: string; noResults: string };
  reserve: {
    label: string;
    note: string;
    name: string;
    phone: string;
    email: string;
    noteField: string;
    send: string;
    sending: string;
    chooseFromMenu: string;
    yourOrder: string;
    empty: string;
    thanks: string;
    thanksNote: string;
    eta: string;
    min: string;
    code: string;
    again: string;
    pickup: string;
    asap: string;
    scheduled: string;
    pickTime: string;
    asapNote: string;
    closedNote: string;
    tomorrow: string;
    newTab: string;
    manageTab: string;
    manageIntro: string;
    manageCodePh: string;
    manageLoad: string;
    forgotCode: string;
    forgotSent: string;
    notFound: string;
    saveChanges: string;
    saved: string;
    cancelOrder: string;
    cancelConfirm: string;
    cancelledMsg: string;
    lockedMsg: string;
    lunch: string;
    dinner: string;
    keep: string;
  };
}

export const DICTIONARIES: Record<Locale, Dict> = {
  it: {
    menuUx: {"categories":"Categorie","search":"Cerca nel menu…","noResults":"Nessun risultato"},
    reserve: {
      label: "Prenota e ritira",
      note: "Prenota la tua pizza online e ritirala sul posto — senza attese.",
      name: "Nome",
      phone: "Telefono",
      email: "Email (per la notifica)",
      noteField: "Note (facoltativo)",
      send: "Invia",
      sending: "Invio…",
      chooseFromMenu: "Scegli dal menu",
      yourOrder: "Il tuo ordine",
      empty: "Tocca ＋ accanto a una voce del menu per aggiungerla",
      thanks: "Grazie!",
      thanksNote: "Ti contatteremo quando la pizza sarà pronta.",
      eta: "Tempo stimato",
      min: "min",
      code: "N. ordine",
      again: "Nuova prenotazione",
      pickup: "Ritiro",
      asap: "Il prima possibile",
      scheduled: "A un orario",
      pickTime: "Scegli un orario",
      asapNote: "L'ordine arriva subito al ristorante. Ti avviseremo via email quando sarà pronto — puoi sempre chiamarci.",
      closedNote: "Ora siamo chiusi — scegli un orario di ritiro qui sotto.",
      tomorrow: "domani",
      newTab: "Nuovo ordine",
      manageTab: "Il mio ordine",
      manageIntro: "Inserisci email e numero d'ordine per vedere e modificare i dettagli.",
      manageCodePh: "N. ordine",
      manageLoad: "Carica",
      forgotCode: "Non ricordi il numero? Invialo alla mia email",
      forgotSent: "Ti abbiamo inviato il numero via email",
      notFound: "Ordine non trovato",
      saveChanges: "Salva modifiche",
      saved: "Salvato ✓",
      cancelOrder: "Annulla ordine",
      cancelConfirm: "Annullare davvero l'ordine?",
      cancelledMsg: "Ordine annullato",
      lockedMsg: "Questo ordine non è più modificabile",
      lunch: "Pranzo",
      dinner: "Cena",
      keep: "No, mantieni",
    },
  },
  pl: {
    menuUx: {"categories":"Kategorie","search":"Szukaj w menu…","noResults":"Nic nie znaleziono"},
    reserve: {
      label: "Zarezerwuj i odbierz",
      note: "Zarezerwuj pizzę online i odbierz na miejscu — bez czekania.",
      name: "Imię",
      phone: "Telefon",
      email: "E-mail (na powiadomienie)",
      noteField: "Uwagi (opcjonalnie)",
      send: "Wyślij",
      sending: "Wysyłam…",
      chooseFromMenu: "Wybierz z menu",
      yourOrder: "Twoje zamówienie",
      empty: "Kliknij ＋ przy pozycji w menu, aby dodać",
      thanks: "Dziękujemy!",
      thanksNote: "Skontaktujemy się, gdy pizza będzie gotowa.",
      eta: "Szacowany czas",
      min: "min",
      code: "Nr zamówienia",
      again: "Nowa rezerwacja",
      pickup: "Odbiór",
      asap: "Jak najszybciej",
      scheduled: "Na godzinę",
      pickTime: "Wybierz godzinę",
      asapNote: "Zamówienie trafia od razu do restauracji. Damy znać e-mailem, gdy będzie gotowe — zawsze możesz też zadzwonić.",
      closedNote: "Teraz zamknięte — wybierz godzinę odbioru poniżej.",
      tomorrow: "jutro",
      newTab: "Nowe zamówienie",
      manageTab: "Moje zamówienie",
      manageIntro: "Podaj e-mail i numer zamówienia, aby zobaczyć i edytować szczegóły.",
      manageCodePh: "Nr zamówienia",
      manageLoad: "Wczytaj",
      forgotCode: "Nie pamiętasz numeru? Wyślij na e-mail",
      forgotSent: "Wysłaliśmy numer na Twój e-mail",
      notFound: "Nie znaleziono zamówienia",
      saveChanges: "Zapisz zmiany",
      saved: "Zapisano ✓",
      cancelOrder: "Anuluj zamówienie",
      cancelConfirm: "Na pewno anulować zamówienie?",
      cancelledMsg: "Zamówienie anulowane",
      lockedMsg: "Tego zamówienia nie można już edytować",
      lunch: "Obiad",
      dinner: "Kolacja",
      keep: "Nie, zostaw",
    },
  },
  en: {
    menuUx: {"categories":"Categories","search":"Search the menu…","noResults":"Nothing found"},
    reserve: {
      label: "Reserve & pick up",
      note: "Reserve your pizza online and pick it up on site — no waiting.",
      name: "Name",
      phone: "Phone",
      email: "Email (for notification)",
      noteField: "Notes (optional)",
      send: "Send",
      sending: "Sending…",
      chooseFromMenu: "Choose from menu",
      yourOrder: "Your order",
      empty: "Tap ＋ next to a menu item to add it",
      thanks: "Thank you!",
      thanksNote: "We'll contact you when your pizza is ready.",
      eta: "Estimated time",
      min: "min",
      code: "Order no.",
      again: "New reservation",
      pickup: "Pickup",
      asap: "As soon as possible",
      scheduled: "At a set time",
      pickTime: "Choose a time",
      asapNote: "Your order goes straight to the restaurant. We'll email you when it's ready — you can always call us too.",
      closedNote: "Closed right now — choose a pickup time below.",
      tomorrow: "tomorrow",
      newTab: "New order",
      manageTab: "My order",
      manageIntro: "Enter your email and order number to view and edit the details.",
      manageCodePh: "Order no.",
      manageLoad: "Load",
      forgotCode: "Forgot the number? Send it to my email",
      forgotSent: "We've emailed you the number",
      notFound: "Order not found",
      saveChanges: "Save changes",
      saved: "Saved ✓",
      cancelOrder: "Cancel order",
      cancelConfirm: "Cancel this order for sure?",
      cancelledMsg: "Order cancelled",
      lockedMsg: "This order can no longer be edited",
      lunch: "Lunch",
      dinner: "Dinner",
      keep: "No, keep it",
    },
  },
  es: {
    menuUx: {"categories":"Categorías","search":"Buscar en el menú…","noResults":"Sin resultados"},
    reserve: {
      label: "Reserva y recoge",
      note: "Reserva tu pizza online y recógela en el local — sin esperas.",
      name: "Nombre",
      phone: "Teléfono",
      email: "Email (para el aviso)",
      noteField: "Notas (opcional)",
      send: "Enviar",
      sending: "Enviando…",
      chooseFromMenu: "Elige del menú",
      yourOrder: "Tu pedido",
      empty: "Toca ＋ junto a un plato del menú para añadirlo",
      thanks: "¡Gracias!",
      thanksNote: "Te contactaremos cuando la pizza esté lista.",
      eta: "Tiempo estimado",
      min: "min",
      code: "N.º de pedido",
      again: "Nueva reserva",
      pickup: "Recogida",
      asap: "Lo antes posible",
      scheduled: "A una hora",
      pickTime: "Elige una hora",
      asapNote: "Tu pedido llega directo al restaurante. Te avisaremos por email cuando esté listo — también puedes llamarnos.",
      closedNote: "Ahora cerrado — elige una hora de recogida abajo.",
      tomorrow: "mañana",
      newTab: "Nuevo pedido",
      manageTab: "Mi pedido",
      manageIntro: "Introduce tu email y el número de pedido para ver y editar los detalles.",
      manageCodePh: "N.º de pedido",
      manageLoad: "Cargar",
      forgotCode: "¿No recuerdas el número? Envíalo a mi email",
      forgotSent: "Te hemos enviado el número por email",
      notFound: "Pedido no encontrado",
      saveChanges: "Guardar cambios",
      saved: "Guardado ✓",
      cancelOrder: "Cancelar pedido",
      cancelConfirm: "¿Cancelar el pedido?",
      cancelledMsg: "Pedido cancelado",
      lockedMsg: "Este pedido ya no se puede editar",
      lunch: "Comida",
      dinner: "Cena",
      keep: "No, mantener",
    },
  },
  fr: {
    menuUx: {"categories":"Catégories","search":"Chercher au menu…","noResults":"Aucun résultat"},
    reserve: {
      label: "Réservez et retirez",
      note: "Réservez votre pizza en ligne et retirez-la sur place — sans attendre.",
      name: "Nom",
      phone: "Téléphone",
      email: "E-mail (pour la notification)",
      noteField: "Remarques (facultatif)",
      send: "Envoyer",
      sending: "Envoi…",
      chooseFromMenu: "Choisir au menu",
      yourOrder: "Votre commande",
      empty: "Touchez ＋ à côté d'un plat du menu pour l'ajouter",
      thanks: "Merci !",
      thanksNote: "Nous vous contacterons quand la pizza sera prête.",
      eta: "Temps estimé",
      min: "min",
      code: "N° commande",
      again: "Nouvelle réservation",
      pickup: "Retrait",
      asap: "Dès que possible",
      scheduled: "À une heure",
      pickTime: "Choisir une heure",
      asapNote: "Votre commande arrive directement au restaurant. Nous vous préviendrons par e-mail dès qu'elle sera prête — vous pouvez aussi nous appeler.",
      closedNote: "Fermé pour le moment — choisissez une heure de retrait ci-dessous.",
      tomorrow: "demain",
      newTab: "Nouvelle commande",
      manageTab: "Ma commande",
      manageIntro: "Saisissez votre e-mail et le numéro de commande pour voir et modifier les détails.",
      manageCodePh: "N° commande",
      manageLoad: "Charger",
      forgotCode: "Numéro oublié ? Envoyez-le à mon e-mail",
      forgotSent: "Nous vous avons envoyé le numéro par e-mail",
      notFound: "Commande introuvable",
      saveChanges: "Enregistrer",
      saved: "Enregistré ✓",
      cancelOrder: "Annuler la commande",
      cancelConfirm: "Annuler vraiment la commande ?",
      cancelledMsg: "Commande annulée",
      lockedMsg: "Cette commande ne peut plus être modifiée",
      lunch: "Déjeuner",
      dinner: "Dîner",
      keep: "Non, garder",
    },
  },
  de: {
    menuUx: {"categories":"Kategorien","search":"Im Menü suchen…","noResults":"Nichts gefunden"},
    reserve: {
      label: "Reservieren & abholen",
      note: "Reserviere deine Pizza online und hol sie vor Ort ab — ohne Warten.",
      name: "Name",
      phone: "Telefon",
      email: "E-Mail (für die Benachrichtigung)",
      noteField: "Anmerkungen (optional)",
      send: "Senden",
      sending: "Senden…",
      chooseFromMenu: "Aus dem Menü wählen",
      yourOrder: "Deine Bestellung",
      empty: "Tippe auf ＋ neben einem Gericht, um es hinzuzufügen",
      thanks: "Danke!",
      thanksNote: "Wir melden uns, wenn deine Pizza fertig ist.",
      eta: "Geschätzte Zeit",
      min: "Min.",
      code: "Bestell-Nr.",
      again: "Neue Reservierung",
      pickup: "Abholung",
      asap: "So schnell wie möglich",
      scheduled: "Zu einer Uhrzeit",
      pickTime: "Uhrzeit wählen",
      asapNote: "Deine Bestellung geht direkt ans Restaurant. Wir melden uns per E-Mail, sobald sie fertig ist — du kannst uns auch anrufen.",
      closedNote: "Momentan geschlossen — wähle unten eine Abholzeit.",
      tomorrow: "morgen",
      newTab: "Neue Bestellung",
      manageTab: "Meine Bestellung",
      manageIntro: "Gib deine E-Mail und Bestellnummer ein, um die Details zu sehen und zu ändern.",
      manageCodePh: "Bestell-Nr.",
      manageLoad: "Laden",
      forgotCode: "Nummer vergessen? An meine E-Mail senden",
      forgotSent: "Wir haben dir die Nummer per E-Mail geschickt",
      notFound: "Bestellung nicht gefunden",
      saveChanges: "Änderungen speichern",
      saved: "Gespeichert ✓",
      cancelOrder: "Bestellung stornieren",
      cancelConfirm: "Bestellung wirklich stornieren?",
      cancelledMsg: "Bestellung storniert",
      lockedMsg: "Diese Bestellung kann nicht mehr geändert werden",
      lunch: "Mittag",
      dinner: "Abend",
      keep: "Nein, behalten",
    },
  },
};
