# Spabi Next 2

Nowa strona pizzerii Spabi Next (Santa Teresa Gallura). Korzysta z tej samej bazy, bota i panelu co `SpabiNext`, ale tamtego projektu nie zmienia.

Next.js 16, React 19, Tailwind 4, GSAP (ScrollTrigger, MorphSVG), Framer Motion, Lenis, Three.js (tylko pudełko w kontakcie, ładowane dopiero w jego pobliżu).

## Pomysł: kęs

Jeden kształt, nadgryzienie (`src/lib/bite.ts`), i jedno tło, które płynie przez całą stronę bez ostrych krawędzi.

- **Ładowanie i przejście „Głodny…?"**: pizza znika kęs po kęsie, potem zjedzony zostaje cały ekran. Przy innych celach pod kurtyną pada nazwa miejsca, np. „Dojazd" (`site/Stage.tsx`)
- **Hero**: zdjęcie klienta w warstwach, okna werandy zapalają się po kolei, nad dachem gwiazdy i gwiazdozbiór w kształcie kawałka pizzy (`site/Hero.tsx`, `site/Stars.tsx`)
- **Nagłówek**: w hero i w menu tylko jeden przycisk, dalej kapsuła z logo i „Menù". Pięć przycisków ze szkicu klienta, godziny i języki są w panelu (`site/Header.tsx`)
- **Tło**: gwiazdy → sos → ciasto → bazylia → ciasto → gwiazdy. `site/Flow.tsx` sam liczy przejście między sąsiednimi sekcjami, także gdy którąś ukryjesz. Faktury leżą w `src/app/tex`
- **Składniki w locie** w przejściach między kolorami, tam gdzie nie ma tekstu (`site/Toss.tsx`)
- **Opis klienta** jak relacja w telefonie: pięć ujęć, które same idą dalej, a nad tekstem nakrywa się stół. Przytrzymanie zatrzymuje, palec przesuwa, słowa z podkreśleniem to przyciski (`site/Story.tsx`)
- **Menu**: pięć talerzy = pięć grup, rozwijana lista kategorii, filtry (mięso, ryby, ostre, cena, alergeny) i szukanie w sześciu językach naraz (`site/MenuSection.tsx`, `lib/dietary.ts`)
- **„Ile masz głodu?"** układa zamówienie z żywego menu. Dopóki nikt nie dotknie suwaka, poziomy przenikają się same, a pizza znika kęs po kęsie (`site/PizzaBites.tsx`); dotknięcie, klawiatura albo pauza oddają ster gościowi (`site/Hunger.tsx`, `lib/hunger.ts`)
- **Kontakt**: sama wiadomość, bez rezerwacji stolika. Kopertą jest pudełko z całą pizzą w 3D: każde pole dorzuca składnik, wiadomość pisze się na wieku, dotknięty kawałek ciągnie za sobą ser. Pudełko otwiera się, gdy widać go choć trochę, w stałym tempie także na wolnym telefonie; po wysłaniu wieko się zamyka i ląduje na nim pieczęć z imieniem (`site/box3d.ts`, `site/PizzaBox.tsx`, formularz w `site/Contact.tsx`)
- **Informacje** w ramkach jak etykiety (`.label` w `globals.css`, `site/GoodToKnow.tsx`)
- **Okna z morfem**: alergeny, rady, dania tygodnia, prywatność, regulamin i cookie wyrastają z klikniętego przycisku i do niego wracają (`site/Morph.tsx`)
- **Stopka** (`site/Footer.tsx`): nawigacja, kontakt, dokumenty i pizza, którą można zjeść. Teksty prawne są w rejestrze (`legal.*`), nazwa firmy i P. IVA w panelu: Sito → Contatti
- **Wi-Fi**: jeden przycisk. Kopiuje hasło, na Androidzie otwiera ustawienia Wi-Fi, na iPhonie wystarczy przytrzymać kod (`site/Wifi.tsx`). Strona nie może sama połączyć telefonu z siecią, przeglądarki na to nie pozwalają. Hasło wpisuje się w `/admin` → Sito; dopóki pole jest puste, strona mówi, że hasło podaje obsługa

## Zdjęcia dań

Zdjęcia w `public/img/dish` są **wygenerowane komputerowo** na podstawie składników z karty i tak są podpisane na stronie. Które danie dostaje które zdjęcie, opisuje `src/lib/dishPhotos.ts`.

- Prawdziwe zdjęcie dodane w `/admin` → Menu zawsze zastępuje wygenerowane.
- Wszystkie wygenerowane wyłącza przełącznik `/admin` → Sito → Foto dei piatti.
- Rico, Completa, Horse Power, Mascalzone i Bombette mają pusty talerz: z karty nie wynika, jak wyglądają.

## Język

Kolejność: wybór gościa (flaga) → język telefonu → kraj połączenia (nagłówek Vercela `x-vercel-ip-country`) → angielski. Język telefonu jest przed krajem, bo Polak na wakacjach łączy się z Włoch.

Kolejność: hero, opis, menu, głód, kontakt, dojazd, stopka.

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
