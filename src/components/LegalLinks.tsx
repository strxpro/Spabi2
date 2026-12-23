"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/i18n/I18nProvider";

/**
 * Stopka prawna: „Made by" + Regulamin + Privacy.
 * Kliknięcie otwiera wyśrodkowany, animowany popout z treścią w języku strony.
 * UWAGA: treść to szablon — zaleca się weryfikację prawną pod kątem lokalnych przepisów (IT).
 */

type Doc = { title: string; sections: { h: string; p: string }[] };
type Loc = { terms: Doc; privacy: Doc; madeBy: string; close: string; cookies: string };

const CONTENT: Record<string, Loc> = {
  it: {
    madeBy: "Creato con 🍕 da",
    close: "Chiudi",
    cookies: "Cookie",
    terms: {
      title: "Termini e Condizioni",
      sections: [
        { h: "1. Ordini", p: "Gli ordini si effettuano online per il ritiro in sede. La conferma avviene quando la cucina accetta l'ordine; il tempo di preparazione parte da quel momento." },
        { h: "2. Prezzi e pagamento", p: "I prezzi sono in Euro e includono l'IVA. Il pagamento avviene al ritiro salvo diversa indicazione." },
        { h: "3. Ritiro e annullamento", p: "L'ordine può essere annullato o modificato finché la cucina non lo accetta. Dopo l'accettazione contattaci al più presto." },
        { h: "4. Responsabilità", p: "In caso di allergie o intolleranze avvisaci prima dell'ordine. Ci riserviamo il diritto di rifiutare ordini in caso di abuso." },
        { h: "5. Contatti", p: "Spabi Express — Piazza Villamarina 28, 07028 Santa Teresa Gallura (SS). Tel. +39 0789 755566, e-mail info@spabinext.com." },
      ],
    },
    privacy: {
      title: "Privacy Policy",
      sections: [
        { h: "1. Dati raccolti", p: "Raccogliamo nome, e-mail e telefono solo per gestire il tuo ordine e comunicare con te." },
        { h: "2. Utilizzo", p: "I dati servono a preparare l'ordine, inviarti aggiornamenti e rispondere ai messaggi. Non vendiamo i tuoi dati a terzi." },
        { h: "3. Conservazione", p: "Conserviamo i dati per il tempo necessario alla gestione degli ordini e agli obblighi di legge." },
        { h: "4. I tuoi diritti (GDPR)", p: "Puoi chiedere accesso, correzione o cancellazione dei tuoi dati scrivendo a info@spabinext.com." },
        { h: "5. Cookie", p: "Il sito usa cookie tecnici necessari al funzionamento e, previo consenso, statistiche anonime. Puoi cambiare la scelta in ogni momento dal link «Cookie» a fondo pagina." },
      ],
    },
  },
  pl: {
    madeBy: "Stworzone z 🍕 przez",
    close: "Zamknij",
    cookies: "Cookie",
    terms: {
      title: "Regulamin",
      sections: [
        { h: "1. Zamówienia", p: "Zamówienia składasz online do odbioru w lokalu. Potwierdzenie następuje, gdy kuchnia przyjmie zamówienie; czas przygotowania liczy się od tego momentu." },
        { h: "2. Ceny i płatność", p: "Ceny są w Euro i zawierają podatek. Płatność następuje przy odbiorze, o ile nie ustalono inaczej." },
        { h: "3. Odbiór i anulowanie", p: "Zamówienie można anulować lub zmienić dopóki kuchnia go nie przyjmie. Po przyjęciu skontaktuj się z nami jak najszybciej." },
        { h: "4. Odpowiedzialność", p: "W razie alergii lub nietolerancji poinformuj nas przed zamówieniem. Zastrzegamy prawo do odmowy w razie nadużyć." },
        { h: "5. Kontakt", p: "Spabi Express — Piazza Villamarina 28, 07028 Santa Teresa Gallura (SS), Włochy. Tel. +39 0789 755566, e-mail info@spabinext.com." },
      ],
    },
    privacy: {
      title: "Polityka Prywatności",
      sections: [
        { h: "1. Zbierane dane", p: "Zbieramy imię, e-mail i telefon wyłącznie w celu obsługi zamówienia i kontaktu z Tobą." },
        { h: "2. Wykorzystanie", p: "Dane służą do przygotowania zamówienia, wysyłania powiadomień i odpowiadania na wiadomości. Nie sprzedajemy danych osobom trzecim." },
        { h: "3. Przechowywanie", p: "Przechowujemy dane przez czas niezbędny do obsługi zamówień i wymogów prawnych." },
        { h: "4. Twoje prawa (RODO)", p: "Możesz zażądać dostępu, poprawienia lub usunięcia danych, pisząc na info@spabinext.com." },
        { h: "5. Pliki cookie", p: "Strona używa niezbędnych cookies technicznych oraz — za Twoją zgodą — anonimowych statystyk. Wybór zmienisz w każdej chwili, klikając „Cookie” na dole strony." },
      ],
    },
  },
  en: {
    madeBy: "Made with 🍕 by",
    close: "Close",
    cookies: "Cookies",
    terms: {
      title: "Terms & Conditions",
      sections: [
        { h: "1. Orders", p: "Orders are placed online for pickup. Confirmation happens when the kitchen accepts the order; prep time starts from that moment." },
        { h: "2. Prices & payment", p: "Prices are in Euro and include tax. Payment is on pickup unless stated otherwise." },
        { h: "3. Pickup & cancellation", p: "An order can be changed or cancelled until the kitchen accepts it. After acceptance, contact us as soon as possible." },
        { h: "4. Liability", p: "For allergies or intolerances, tell us before ordering. We may refuse orders in case of abuse." },
        { h: "5. Contact", p: "Spabi Express — Piazza Villamarina 28, 07028 Santa Teresa Gallura (SS), Italy. Tel. +39 0789 755566, e-mail info@spabinext.com." },
      ],
    },
    privacy: {
      title: "Privacy Policy",
      sections: [
        { h: "1. Data we collect", p: "We collect your name, e-mail and phone only to handle your order and communicate with you." },
        { h: "2. Use", p: "Data is used to prepare your order, send updates and reply to messages. We do not sell your data to third parties." },
        { h: "3. Retention", p: "We keep data as long as needed to handle orders and meet legal obligations." },
        { h: "4. Your rights (GDPR)", p: "You can request access, correction or deletion of your data by writing to info@spabinext.com." },
        { h: "5. Cookies", p: "The site uses technical cookies required for operation and, with your consent, anonymous statistics. You can change your choice anytime via the “Cookies” link in the footer." },
      ],
    },
  },
  es: {
    madeBy: "Creado con 🍕 por",
    close: "Cerrar",
    cookies: "Cookies",
    terms: {
      title: "Términos y Condiciones",
      sections: [
        { h: "1. Pedidos", p: "Los pedidos se realizan online para recoger. La confirmación ocurre cuando la cocina acepta el pedido; el tiempo de preparación empieza en ese momento." },
        { h: "2. Precios y pago", p: "Los precios son en Euros e incluyen impuestos. El pago se realiza al recoger salvo indicación contraria." },
        { h: "3. Recogida y cancelación", p: "El pedido puede modificarse o cancelarse hasta que la cocina lo acepte. Tras la aceptación, contáctanos cuanto antes." },
        { h: "4. Responsabilidad", p: "En caso de alergias o intolerancias, avísanos antes de pedir. Podemos rechazar pedidos en caso de abuso." },
        { h: "5. Contacto", p: "Spabi Express — Piazza Villamarina 28, 07028 Santa Teresa Gallura (SS), Italia. Tel. +39 0789 755566, e-mail info@spabinext.com." },
      ],
    },
    privacy: {
      title: "Política de Privacidad",
      sections: [
        { h: "1. Datos recogidos", p: "Recogemos nombre, e-mail y teléfono solo para gestionar tu pedido y comunicarnos contigo." },
        { h: "2. Uso", p: "Los datos sirven para preparar el pedido, enviar avisos y responder mensajes. No vendemos tus datos a terceros." },
        { h: "3. Conservación", p: "Conservamos los datos el tiempo necesario para gestionar pedidos y cumplir obligaciones legales." },
        { h: "4. Tus derechos (RGPD)", p: "Puedes pedir acceso, corrección o eliminación de tus datos escribiendo a info@spabinext.com." },
        { h: "5. Cookies", p: "El sitio usa cookies técnicas necesarias y, con tu consentimiento, estadísticas anónimas. Puedes cambiar tu elección en cualquier momento desde el enlace «Cookies» del pie de página." },
      ],
    },
  },
  fr: {
    madeBy: "Créé avec 🍕 par",
    close: "Fermer",
    cookies: "Cookies",
    terms: {
      title: "Conditions Générales",
      sections: [
        { h: "1. Commandes", p: "Les commandes se font en ligne pour un retrait. La confirmation a lieu quand la cuisine accepte la commande ; le temps de préparation démarre à ce moment." },
        { h: "2. Prix et paiement", p: "Les prix sont en Euros et incluent la taxe. Le paiement se fait au retrait sauf indication contraire." },
        { h: "3. Retrait et annulation", p: "Une commande peut être modifiée ou annulée jusqu'à son acceptation par la cuisine. Après, contactez-nous au plus vite." },
        { h: "4. Responsabilité", p: "En cas d'allergies ou d'intolérances, prévenez-nous avant de commander. Nous pouvons refuser des commandes en cas d'abus." },
        { h: "5. Contact", p: "Spabi Express — Piazza Villamarina 28, 07028 Santa Teresa Gallura (SS), Italie. Tél. +39 0789 755566, e-mail info@spabinext.com." },
      ],
    },
    privacy: {
      title: "Politique de Confidentialité",
      sections: [
        { h: "1. Données collectées", p: "Nous collectons nom, e-mail et téléphone uniquement pour gérer votre commande et communiquer avec vous." },
        { h: "2. Utilisation", p: "Les données servent à préparer la commande, envoyer des mises à jour et répondre aux messages. Nous ne vendons pas vos données." },
        { h: "3. Conservation", p: "Nous conservons les données le temps nécessaire à la gestion des commandes et aux obligations légales." },
        { h: "4. Vos droits (RGPD)", p: "Vous pouvez demander l'accès, la correction ou la suppression de vos données en écrivant à info@spabinext.com." },
        { h: "5. Cookies", p: "Le site utilise des cookies techniques nécessaires et, avec votre accord, des statistiques anonymes. Vous pouvez changer votre choix à tout moment via le lien « Cookies » en bas de page." },
      ],
    },
  },
  de: {
    madeBy: "Erstellt mit 🍕 von",
    close: "Schließen",
    cookies: "Cookies",
    terms: {
      title: "AGB",
      sections: [
        { h: "1. Bestellungen", p: "Bestellungen erfolgen online zur Abholung. Die Bestätigung erfolgt, wenn die Küche die Bestellung annimmt; die Zubereitungszeit beginnt ab diesem Moment." },
        { h: "2. Preise & Zahlung", p: "Preise sind in Euro inkl. Steuer. Die Zahlung erfolgt bei Abholung, sofern nicht anders angegeben." },
        { h: "3. Abholung & Stornierung", p: "Eine Bestellung kann geändert oder storniert werden, bis die Küche sie annimmt. Danach kontaktiere uns möglichst schnell." },
        { h: "4. Haftung", p: "Bei Allergien oder Unverträglichkeiten informiere uns vor der Bestellung. Bei Missbrauch können wir Bestellungen ablehnen." },
        { h: "5. Kontakt", p: "Spabi Express — Piazza Villamarina 28, 07028 Santa Teresa Gallura (SS), Italien. Tel. +39 0789 755566, E-Mail info@spabinext.com." },
      ],
    },
    privacy: {
      title: "Datenschutz",
      sections: [
        { h: "1. Erhobene Daten", p: "Wir erheben Name, E-Mail und Telefon nur zur Bearbeitung deiner Bestellung und zur Kommunikation." },
        { h: "2. Nutzung", p: "Die Daten dienen der Zubereitung, dem Versand von Updates und der Beantwortung von Nachrichten. Wir verkaufen keine Daten." },
        { h: "3. Speicherung", p: "Wir speichern Daten so lange wie für Bestellungen und gesetzliche Pflichten nötig." },
        { h: "4. Deine Rechte (DSGVO)", p: "Du kannst Auskunft, Korrektur oder Löschung deiner Daten unter info@spabinext.com verlangen." },
        { h: "5. Cookies", p: "Die Seite nutzt notwendige technische Cookies und – mit deiner Zustimmung – anonyme Statistiken. Deine Wahl kannst du jederzeit über den Link „Cookies“ am Seitenende ändern." },
      ],
    },
  },
};

export default function LegalLinks() {
  const { locale } = useI18n();
  const c = CONTENT[locale] ?? CONTENT.en;
  const [open, setOpen] = useState<null | "terms" | "privacy">(null);

  // pozwól otworzyć popout z dowolnego miejsca (np. checkbox w formularzu):
  // window.dispatchEvent(new CustomEvent("spabi-open-legal", { detail: { tab: "terms" } }))
  useEffect(() => {
    const h = (e: Event) => {
      const tab = (e as CustomEvent).detail?.tab;
      setOpen(tab === "privacy" ? "privacy" : "terms");
    };
    window.addEventListener("spabi-open-legal", h as EventListener);
    return () => window.removeEventListener("spabi-open-legal", h as EventListener);
  }, []);

  // gdy modal otwarty: zablokuj scroll strony pod spodem + zamykaj Escape
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: open !== null } }));
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: false } }));
    };
  }, [open]);

  const doc = open === "terms" ? c.terms : open === "privacy" ? c.privacy : null;

  return (
    <>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => setOpen("terms")} className="underline underline-offset-2 hover:text-pink">
          {c.terms.title}
        </button>
        
        <button type="button" onClick={() => setOpen("privacy")} className="underline underline-offset-2 hover:text-pink">
          {c.privacy.title}
        </button>
        
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("spabi-open-cookies"))}
          className="underline underline-offset-2 hover:text-pink"
        >
          {c.cookies}
        </button>
        
        <span>
          <a href="mailto:shardananuragici@gmail.com" className="font-bold hover:text-pink">
            Shardana Nuragici
          </a>
        </span>
      </div>

      <AnimatePresence>
        {doc && (
          <>
            <motion.div
              key="bg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(null)}
              className="fixed inset-0 z-[80] bg-ink/50 backdrop-blur-sm"
            />
            <motion.div
              key="modal"
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="admin-scroll fixed left-1/2 top-1/2 z-[81] max-h-[85vh] w-[min(92vw,560px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[2rem] bg-cream p-7 shadow-[0_24px_70px_rgba(0,0,0,0.35)]"
            >
              {/* X przyklejony do prawego górnego rogu — widoczny też przy scrollu treści */}
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label={c.close}
                className="sticky top-0 z-10 float-right -mr-2 -mt-2 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink/10 text-xl text-ink shadow-sm backdrop-blur-sm transition-colors hover:rotate-90 hover:bg-red hover:text-cream"
                style={{ transition: "transform .25s ease, background .2s, color .2s" }}
              >
                ×
              </button>
              <div className="mb-4 pr-10">
                <h3 className="font-display text-3xl text-red">{doc.title}</h3>
              </div>
              <div className="grid gap-4">
                {doc.sections.map((s, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.05 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <h4 className="font-poster text-sm uppercase tracking-wide text-ink">{s.h}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink/70">{s.p}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
