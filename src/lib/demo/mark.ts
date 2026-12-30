/** Znak wersji danych demo: po nim serwer, panel i pozostałe funkcje poznają, czyja kopia jest nowsza. */
export type Mark = { v: number; born: string; rev: number; own: number; tag: string };

export const markOf = (s: Partial<Mark>): Mark => ({ v: s.v ?? 0, born: s.born ?? "", rev: s.rev ?? 0, own: s.own ?? 0, tag: s.tag ?? "" });

/**
 * Czy `a` ma zastąpić `b`.
 * Ta sama historia: wygrywa dalsza. Inna historia znaczy, że demo zaczęło od nowa:
 * wtedy wracają zmiany właściciela, chyba że ktoś już zdążył coś zmienić w tej nowej.
 */
export const better = (a: Mark, b: Mark) => a.v === b.v && (a.born === b.born ? a.rev > b.rev : a.own > 0 && b.own === 0);
