import type { Locale } from "@/i18n/config";

/**
 * W jakim języku pisze gość. Strona może być po angielsku, a pytanie po polsku: odpowiadamy w języku pytania.
 * Liczą się krótkie, częste słowa i litery typowe dla języka; nazwy dań nic nie mówią, bo wszędzie są włoskie.
 */
const WORDS: Record<Locale, string> = {
  it: "ciao no si salve buongiorno buonasera grazie che cosa come dove quando quanto quale quali per con senza sono siete avete posso puo vorrei voglio cerco consigli consigliate mi ti ci il lo gli un uno una della del dei delle di da e o ma non piu anche oggi stasera domani aperti aperto chiuso prenotare tavolo carne pesce piccante qualcosa dolce c'e fate portate abbiamo",
  pl: "czesc hej witam dzien dobry dobry wieczor dziekuje dzieki prosze czy co jak gdzie kiedy ile jaka jaki jakie jaka ktora ktory polecasz polecacie macie jest sa mozna moge chce chcialbym chcialabym szukam dla na do z ze bez i oraz lub albo nie tak tez dzis dzisiaj jutro wieczorem otwarte otwarci zamkniete stolik miesa mieso ryba ryby ostre ostra cos slodkiego dziecko dzieci",
  en: "hi no yes hello hey thanks thank please what which where when how much many is are do does can could would i i'm we you your the a an and or but not with without for to of in on at today tonight tomorrow open closed book table meat fish spicy something sweet any have like want looking recommend suggest",
  es: "hola buenas buenos dias tardes noches gracias que como donde cuando cuanto cual cuales por para con sin es son esta estan teneis tienen tiene hay puedo quiero quisiera busco recomiendas recomendais me te el los las un una unos del de y o pero no mas tambien hoy manana noche abierto abiertos cerrado reservar mesa carne pescado picante algo dulce",
  fr: "bonjour bonsoir salut merci s'il plait que quoi quel quelle quels quelles comment ou quand combien est sont avez vous tu je j'ai on nous puis peux voudrais veux cherche conseillez conseilles le les des du de la un une et mais ne pas plus aussi avec sans pour aujourd'hui ce soir demain ouvert ouverts ferme reserver table viande poisson epice piquant quelque chose sucre c'est qu'est",
  de: "hallo guten tag abend moin danke bitte was wie wo wann wieviel welche welcher welches ist sind habt haben hast kann konnen ich wir ihr sie mochte will suche empfiehlst empfehlt der die das den dem ein eine einen und oder aber nicht kein keine auch mit ohne fur heute morgen offen geoffnet geschlossen tisch reservieren fleisch fisch scharf etwas susses gibt es",
};
const LETTERS: [RegExp, Locale][] = [[/[łąężźśćń]/i, "pl"], [/[ñ¿¡]/i, "es"], [/[ßäöü]/i, "de"], [/[çêœëîû]/i, "fr"], [/[ìò]/i, "it"]];

const flat = (s: string) => s.toLowerCase().replace(/[’`]/g, "'").normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/ß/g, "ss");
const LANGS = Object.keys(WORDS) as Locale[];
/** Słowo wspólne dla kilku języków („la", „no") waży odpowiednio mniej. */
const WEIGHT = new Map<string, Map<Locale, number>>();
for (const l of LANGS) for (const w of new Set(WORDS[l].split(" "))) WEIGHT.set(w, (WEIGHT.get(w) ?? new Map<Locale, number>()).set(l, 1));
for (const m of WEIGHT.values()) for (const l of m.keys()) m.set(l, 1 / m.size);

function one(text: string, page: Locale): Locale | null {
  const n = Object.fromEntries(LANGS.map((l) => [l, 0])) as Record<Locale, number>;
  for (const w of flat(text).split(/[^\p{L}']+/u)) for (const [l, k] of WEIGHT.get(w) ?? []) n[l] += k;
  for (const [r, l] of LETTERS) if (r.test(text)) n[l] += 1.5;
  const top = LANGS.reduce((a, b) => (n[b] > n[a] ? b : a), page);
  return n[top] >= 1 && (top === page || n[top] >= n[page] + 0.5) ? top : null;
}

/** Ostatnia wiadomość rozstrzyga; gdy jest za krótka („Margherita?"), patrzymy na poprzednie, a na końcu na język strony. */
export function speaks(texts: string[], page: Locale): Locale {
  for (const t of texts) {
    const l = one(t, page);
    if (l) return l;
  }
  return page;
}
