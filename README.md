# Spabi Next 2

Nowa strona pizzerii Spabi Next (Santa Teresa Gallura). Korzysta z tej samej bazy, bota i panelu co `SpabiNext`, ale tamtego projektu nie zmienia.

Next.js 16, React 19, Tailwind 4, GSAP (ScrollTrigger, MorphSVG), Framer Motion, Lenis, Three.js (tylko pudełko w kontakcie, ładowane dopiero w jego pobliżu).

## Pomysł: kęs

Jeden kształt, nadgryzienie (`src/lib/bite.ts`), i jedno tło, które płynie przez całą stronę bez ostrych krawędzi.

- **Ładowanie i przejście „Głodny…?"**: pizza znika kęs po kęsie, dopóki strona się wczytuje. To HTML i CSS z serwera, więc rusza od pierwszej klatki i nie szarpie, gdy telefon jest zajęty. Potem cały ekran zostaje zjedzony z każdej strony (płótno 2D). Przy innych celach pod kurtyną pada nazwa miejsca, np. „Dojazd" (`site/Stage.tsx`)
- **Hero**: zdjęcie klienta w warstwach, okna werandy zapalają się po kolei, zza dachu wschodzi księżyc, który okazuje się nadgryzioną pizzą (stuknięty daje się gryźć dalej), wyżej gwiazdy i gwiazdozbiór w kształcie kawałka pizzy (`site/Hero.tsx`, `site/Moon.tsx`, `site/Stars.tsx`)
- **Nagłówek**: w hero i w menu tylko jeden przycisk, dalej kapsuła z logo i „Menù". Pięć przycisków ze szkicu klienta, godziny i języki są w karcie, która wysuwa się z boku; zamyka ją dotknięcie strony albo odsunięcie palcem (`site/Header.tsx`)
- **Tło**: gwiazdy → sos → ciasto → bazylia → ciasto → gwiazdy. `site/Flow.tsx` sam liczy przejście między sąsiednimi sekcjami, także gdy którąś ukryjesz. Faktury leżą w `src/app/tex`
- **Składniki w locie** w przejściach między kolorami, tam gdzie nie ma tekstu (`site/Toss.tsx`)
- **Opis klienta** jak relacja w telefonie: pięć ujęć, które same idą dalej, a nad tekstem nakrywa się stół. Przytrzymanie zatrzymuje, palec przesuwa, słowa z podkreśleniem to przyciski (`site/Story.tsx`)
- **Menu**: pięć talerzy = pięć grup, lista kategorii, filtry (mięso, ryby, ostre, cena, alergeny) i szukanie w sześciu językach naraz. Na telefonie lista i filtry wjeżdżają jako okno od dołu (`site/MenuSection.tsx`, `site/Sheet.tsx`, `lib/dietary.ts`)
- **„Ile masz głodu?"** układa zamówienie z żywego menu pod liczbę osób i ochotę (pizza, mięso, ryba, bez mięsa, bez mleka). Głód to kęsy ze śladami zębów, które znikają z pizzy na talerzu; można przesuwać suwak albo dotykać pizzy. Każde danie da się wymienić osobno, a dotknięte otwiera się w menu. Dopóki nikt nie dotknie, poziomy zmieniają się same (`site/Hunger.tsx`, `site/HungerPizza.tsx`, `site/BitePizza.tsx`, `site/HungerSlider.tsx`, `lib/hunger.ts`)
- **Kontakt**: sama wiadomość, bez rezerwacji stolika. Kopertą jest pudełko z całą pizzą w 3D: każde pole dorzuca składnik, wiadomość pisze się na wieku, dotknięty kawałek ciągnie za sobą ser. Pudełko otwiera się, gdy widać go choć trochę, w stałym tempie także na wolnym telefonie; po wysłaniu wieko się zamyka i ląduje na nim pieczęć z imieniem (`site/box3d.ts`, `site/PizzaBox.tsx`, formularz w `site/Contact.tsx`)
- **Informacje** w ramkach jak etykiety (`.label` w `globals.css`, `site/GoodToKnow.tsx`)
- **Okna z morfem**: alergeny, rady, dania tygodnia, prywatność, regulamin i cookie wyrastają z klikniętego przycisku i do niego wracają (`site/Morph.tsx`)
- **Stopka** (`site/Footer.tsx`): nawigacja, kontakt, dokumenty i pizza, którą można zjeść. Teksty prawne są w rejestrze (`legal.*`), nazwa firmy i P. IVA w panelu: Sito → Contatti
- **Wi-Fi**: „Połącz" kopiuje hasło i rozwija kod QR z animacją, na Androidzie otwiera ustawienia Wi-Fi, na iPhonie wystarczy przytrzymać kod. Obok jest samo „Skopiuj hasło" (`site/Wifi.tsx`). Strona nie może sama połączyć telefonu z siecią, przeglądarki na to nie pozwalają. Hasło wpisuje się w `/admin` → Sito albo w zmiennej `NEXT_PUBLIC_WIFI_PASSWORD`, nigdy w repozytorium; dopóki pole jest puste, strona mówi, że hasło podaje obsługa

## Zdjęcia dań

Zdjęcia w `public/img/dish` są **wygenerowane komputerowo** na podstawie składników z karty i tak są podpisane na stronie. Które danie dostaje które zdjęcie, opisuje `src/lib/dishPhotos.ts`.

- Prawdziwe zdjęcie dodane w `/admin` → Menu zawsze zastępuje wygenerowane.
- Wszystkie wygenerowane wyłącza przełącznik `/admin` → Sito → Foto dei piatti.
- Rico, Completa, Horse Power, Mascalzone i Bombette mają pusty talerz: z karty nie wynika, jak wyglądają.

## Język

Kolejność: wybór gościa (flaga) → język telefonu → kraj połączenia (nagłówek Vercela `x-vercel-ip-country`) → angielski. Język telefonu jest przed krajem, bo Polak na wakacjach łączy się z Włoch.

Kolejność: hero, opis, menu, głód, nowości, kontakt, dojazd, stopka.

## Czat dla gości

- Rozmówca zna menu, ceny, alergeny, godziny i dojazd. Fakty bierze z żywej bazy, danie z odpowiedzi otwiera się w menu (`src/lib/guest/brain.ts`).
- Okno zajmuje dolną część ekranu, strona zostaje widoczna; zsuwa się je palcem w dół.
- Dymek pojawia się po chwili w jednym miejscu, ma tekst dobrany do sekcji i wyrasta z przycisku. Zamknięcie pyta: tylko ten czy więcej nie pokazywać (`site/Corner.tsx`, `site/Chat.tsx`).
- Po trzech wiadomościach prosi o e-mail i kod. Rozmowa z innego telefonu łączy się wtedy z poprzednią (`src/lib/guest/core.ts`).
- Bez klucza AI odpowiadają gotowe reguły w sześciu językach.
- Sąsiedni przycisk zmienia się razem z sekcją.

## Panel

`/admin` to prosta aplikacja na telefon: Oggi, Menù, asystent, Persone, Sito i szukanie we wszystkim (`src/components/admin/app`). Poprzedni panel jest pod `/admin/classico`.

- Asystent i bot na Telegramie mają jedną wspólną historię, także głosówki.
- Długa prośba zamienia się w listę punktów: edytuj, anuluj, potwierdź. Danie bez zdjęcia dostaje pasujące z menu albo pizzę złożoną ze składników, z podpisem „zdjęcie poglądowe" (`src/lib/autoPhoto.ts`).
- Bot na `/admin` wysyła jednorazowy link do logowania, ważny 10 minut.
- Raporty: dni, godzina i zawartość w Sito → Rapporti. Wysyła je `/api/cron`.

## Wersja demo

`NEXT_PUBLIC_DEMO=1` odcina stronę od prawdziwej bazy. Nie używa bazy ani płatnego magazynu: dane trzyma mała funkcja `/api/demo/mem`, a kopię telefon z otwartym panelem (`src/components/admin/app/keep.ts`). Gdy strona po dłuższej ciszy zacznie od nowa, panel sam oddaje jej ostatnie zmiany. Potrzebny jest `DEMO_KEY` (dowolny długi tekst). Osoby i liczby są przykładowe, hasło do panelu to `123`, a e-maile nie wychodzą, tylko widać je na ekranie. **Nie włączaj tego na prawdziwej stronie.** Zmiana liczby `SEED` w `src/lib/demo/store.ts` przywraca czyste demo.

## Gdzie co zmienić

| Co | Gdzie |
|---|---|
| Teksty, zdjęcia, godziny, kolory, przyciski, sekcje | `/admin` → Sito |
| Dania, ceny, zdjęcia dań, nazwy kategorii | `/admin` → Menu |
| To samo głosem | `/admin` → Sito → Voce albo bot na Telegramie |
| Zablokowanie strony | `/admin` → Sito → Aperto o chiuso |
| Teksty domyślne w 6 językach | `src/content/registry.ts` |
| Kolory domyślne | `src/content/model.ts` i `src/app/globals.css` |

Zmiany treści zapisują się w tabeli `site_settings` pod kluczami `site_content` i `site_content_prev` (kopia do cofnięcia). Treści nie wymagają migracji. Czat, newsletter, statystyki, etykiety „nowość/okazja" i raporty potrzebują `supabase/migrations/0018_spabi2.sql` (tylko dodaje, niczego nie zmienia ani nie usuwa).

## Uruchomienie

```bash
npm install
npm run dev                          # z bazą
NEXT_PUBLIC_PREVIEW=1 npm run dev    # podgląd offline, bez bazy i serwera
```

Zmienne środowiskowe: `.env.example`.

## Przełączenie ze starej strony

1. Vercel: zaimportuj to repozytorium i przepisz zmienne ze starego projektu. Ustaw mocne `ORDER_ADMIN_SECRET` i `CRON_SECRET`, bez `NEXT_PUBLIC_DEMO`.
2. Supabase → SQL Editor: uruchom `supabase/migrations/0018_spabi2.sql`.
3. Sprawdź stronę i `/admin` na adresie `*.vercel.app`.
4. Przenieś domenę `spabinext.com` na nowy projekt.
5. Otwórz `https://www.spabinext.com/api/telegram/setup?secret=HASŁO`. Bot zacznie słuchać nowej strony i będzie umiał zmieniać teksty, godziny i kolory.

Obie strony mają wspólną bazę: zmiana menu, cen albo blokady strony w jednym panelu działa w obu.

## Make

Na razie działa jak dotąd. Po dodaniu `SMTP_USER` i `SMTP_PASS` e-maile z formularza, kody, newsletter i powiadomienia idą prosto ze strony (`src/lib/dispatch.ts`). Przez Make nadal idą nowe zamówienia online i ich przyciski na Telegramie.
