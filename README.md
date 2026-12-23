# Spabi Next 2

Nowa strona pizzerii Spabi Next (Santa Teresa Gallura). Korzysta z tej samej bazy, bota i panelu co `SpabiNext`, ale tamtego projektu nie zmienia.

Next.js 16, React 19, Tailwind 4, GSAP (ScrollTrigger, MorphSVG), Framer Motion, Lenis.

## Pomysł: kęs

Wszystko jest zbudowane z jednego kształtu, nadgryzienia (`src/lib/bite.ts`).

- **Ładowanie i przejście „Głodny…?"**: pizza znika kęs po kęsie, potem zjedzony zostaje cały ekran (`site/Stage.tsx`)
- **Hero**: zdjęcie klienta w warstwach, okna werandy zapalają się po kolei, logo zachodzi za dach (`site/Hero.tsx`)
- **Pięć przycisków** ze szkicu klienta plus `»` z logo (`site/Dock.tsx`)
- **Opis klienta** z jednym kształtem, który zmienia się przy każdym akapicie (`site/Story.tsx`)
- **„Ile masz głodu?"** układa zamówienie z żywego menu (`site/Hunger.tsx`, `lib/hunger.ts`)

## Gdzie co zmienić

| Co | Gdzie |
|---|---|
| Teksty, zdjęcia, godziny, kolory, przyciski, sekcje | `/admin` → Sito |
| Dania, ceny, zdjęcia dań, nazwy kategorii | `/admin` → Menu |
| To samo głosem | `/admin` → Sito → Voce albo bot na Telegramie |
| Zablokowanie strony | `/admin` → Sito → Aperto o chiuso |
| Teksty domyślne w 6 językach | `src/content/registry.ts` |
| Kolory domyślne | `src/content/model.ts` i `src/app/globals.css` |

Zmiany treści zapisują się w tabeli `site_settings` pod kluczami `site_content` i `site_content_prev` (kopia do cofnięcia). Migracja nie jest potrzebna.

## Uruchomienie

```bash
npm install
npm run dev                          # z bazą
NEXT_PUBLIC_PREVIEW=1 npm run dev    # podgląd offline, bez bazy i serwera
```

Zmienne środowiskowe: `.env.example`.

## Przełączenie ze starej strony

1. Vercel: zaimportuj to repozytorium i przepisz zmienne ze starego projektu.
2. Sprawdź stronę i `/admin` na adresie `*.vercel.app`.
3. Przenieś domenę `spabinext.com` na nowy projekt.
4. Otwórz `https://www.spabinext.com/api/telegram/setup?secret=HASŁO`. Bot zacznie słuchać nowej strony i będzie umiał zmieniać teksty, godziny i kolory.

Obie strony mają wspólną bazę: zmiana menu, cen albo blokady strony w jednym panelu działa w obu.

## Make

Na razie działa jak dotąd. Po dodaniu `SMTP_USER` i `SMTP_PASS` e-maile z formularza, kody i powiadomienia idą prosto ze strony (`src/lib/dispatch.ts`). Przez Make nadal idą nowe zamówienia online i ich przyciski na Telegramie.
