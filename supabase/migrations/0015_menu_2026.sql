-- ============================================================
-- SpabiNext — KARTA 2026 (Menù Spabi Next, edizione 2026)
-- Zastępuje poprzednią kartę Spabi Express w bazie.
-- Wygenerowane z src/lib/menuData.ts (scripts/gen-menu-sql.js).
-- Uruchom w Supabase: SQL Editor → wklej CAŁOŚĆ → Run
-- ============================================================

begin;

-- Stara karta znika w całości (menu_items leci kaskadą po kategoriach).
delete from public.menu_items;
delete from public.menu_categories;

-- Antipasti di Terra
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('antipasti-terra', 'Antipasti di Terra', 'Antipasti e non…', 'Serviti con pane della casa (1)', 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('antipasti-terra', 'Taglierino Spabi', array['salumi-formaggi-sardi']::text[], '20,00', 'per due persone', null, array[7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('antipasti-terra', 'Tartare di Manzo', array['letto-melanzane-fritte','olio-evo-basilico']::text[], '15,00', null, null, array[1]::smallint[], 10);

-- Antipasti dal Mare
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('antipasti-mare', 'Antipasti dal Mare', 'Antipasti e non…', 'Serviti con pane della casa (1)', 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('antipasti-mare', 'Calamari Fritti', array['calamari-fritti']::text[], '15,00', null, null, array[1,14,0]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('antipasti-mare', 'Insalata di Mare', array['servito-olio-aglio-prezzemolo']::text[], '15,00', null, null, array[2,4,9,14]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('antipasti-mare', 'Insalata di Polpo al Limone', array['servito-olio-aglio-prezzemolo']::text[], '15,00', null, null, array[14]::smallint[], 20);

-- Sfiziosità Fritte
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('sfiziosita-fritte', 'Sfiziosità Fritte', 'Da condividere', null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Fiori di Zucca in Pastella', array['fiori-zucca','in-pastella']::text[], '5,00', null, null, array[1,0]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Mix di Verdurine in Pastella', array['mix-verdurine']::text[], '5,00', null, null, array[1,0]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Mozzarelline', array['mozzarelline-impanate']::text[], '5,00', null, null, array[1,3,7,0]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Nuggets di Pollo', null, '5,00', null, null, array[1,3,0]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Olive all''Ascolana', array['olive-ripiene-carne']::text[], '5,00', null, null, array[1,3,7,0]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Patatine', array['patatine-fritte']::text[], '5,00', null, null, array[0]::smallint[], 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Pollo Mex', array['pollo-piccante-mex']::text[], '5,00', null, null, array[1,3,0]::smallint[], 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sfiziosita-fritte', 'Supplì di Riso Mignon', array['suppli-pomodoro-mozzarella']::text[], '1,50', 'cad.', null, array[1,3,7,0]::smallint[], 70);

-- Pizze Speciali e Novità
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('pizze-speciali', 'Pizze Speciali e Novità', 'Le nostre pizze', null, 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Amatriciana 2.0', array['burrata','doppio-pomodoro','pancetta','pecorino','pepe','basilico']::text[], '15,00', null, 'amatriciana-2-0', array[1,7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Caccia Grossa', array['pomodoro','mozzarella','mozzarella-bufala','prosciutto-cinghiale']::text[], '16,00', null, 'caccia-grossa', array[1,7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Capitan Ventosa', array['mozzarella','insalata-polpo','pomodorini','olio-evo-aglio-prezzemolo']::text[], '15,00', null, 'capitan-ventosa', array[1,7,14]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Chilivani', array['pomodoro','mozzarella','straccetti-cavallo','rucola','grana','olio-evo-aglio-prezzemolo']::text[], '15,00', null, 'chilivani', array[1,7]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Facocero', array['pomodoro','mozzarella','stracciatella','prosciutto-cinghiale','pomodorini']::text[], '16,00', null, 'facocero', array[1,7]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Forrest Gump', array['doppio-pomodoro','stracciatella','gamberi','zucchine','olio-evo']::text[], '16,00', null, 'forrest-gump', array[1,2,7,0]::smallint[], 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Luna Nera', array['burrata','pate-olive','nduja','pomodorini']::text[], '15,00', null, 'luna-nera', array[1,7]::smallint[], 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Mezzaluna', array['burrata','prosciutto-crudo','pomodorini','rucola','olio-evo']::text[], '15,00', null, 'mezzaluna', array[1,7]::smallint[], 70);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Parmigiana', array['doppio-pomodoro','mozzarella','melanzane-fritte','parmigiano','basilico']::text[], '13,00', null, 'parmigiana', array[1,7]::smallint[], 80);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Pescatora', array['pomodoro','insalata-mare','olio-evo-aglio-prezzemolo']::text[], '15,00', null, 'pescatora', array[1,2,4,9,14]::smallint[], 90);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Pippo', array['pomodoro','mozzarella','salsiccia','melanzane-fritte','patatine-fritte']::text[], '13,00', null, 'pippo', array[1,7,0]::smallint[], 100);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Sky', array['mozzarella','pate-olive','pancetta','patate-al-forno','pomodorini-in-cottura']::text[], '14,00', null, 'sky', array[1,7]::smallint[], 110);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Squid Game', array['pomodoro','mozzarella','calamari-fritti']::text[], '15,00', null, 'squid-game', array[1,7,14,0]::smallint[], 120);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Stracca', array['pomodoro','mozzarella','stracciatella','prosciutto-crudo','pomodorini']::text[], '14,00', null, 'stracca', array[1,7]::smallint[], 130);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-speciali', 'Super Diavola', array['pomodoro','mozzarella','salsiccia-piccante','nduja','pomodorini','olio-piccante']::text[], '13,00', null, 'super-diavola', array[1,7]::smallint[], 140);

-- Pizze Bianche
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('pizze-bianche', 'Pizze Bianche', 'Le nostre pizze', null, 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Amalfi', array['mozzarella','mozzarella-bufala','friarielli','pomodorini']::text[], '14,00', null, 'amalfi', array[1,7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Cecò', array['mozzarella','stracciatella','salmone','zucchine','pomodorini','rucola']::text[], '16,00', null, 'ceco', array[1,4,7,0]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Italia', array['mozzarella','mozzarella-bufala','pomodorini','rucola']::text[], '14,00', null, 'italia', array[1,7]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Monzon', array['mozzarella','brie','prosciutto-cotto','fiori-zucca']::text[], '13,00', null, 'monzon', array[1,7]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Muzzaro', array['mozzarella','carciofi','bottarga']::text[], '13,00', null, 'muzzaro', array[1,4,7]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Norvegia', array['mozzarella','panna','salmone']::text[], '13,00', null, 'norvegia', array[1,4,7,0]::smallint[], 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Ninni', array['mozzarella','gorgonzola','pancetta','zucchine','noci']::text[], '14,00', null, 'ninni', array[1,7,8]::smallint[], 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Scomposta', array['mozzarella','ricotta','fiori-zucca','bottarga']::text[], '15,00', null, 'scomposta', array[1,4,7]::smallint[], 70);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Terra Mia', array['mozzarella','salsiccia-fresca','friarielli']::text[], '12,00', null, 'terra-mia', array[1,7]::smallint[], 80);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Zio Paul', array['mozzarella','ricotta','acciughe','olive','pomodorini']::text[], '14,00', null, 'zio-paul', array[1,4,7]::smallint[], 90);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', 'Zuccotta', array['mozzarella','acciughe','fiori-zucca']::text[], '12,00', null, 'zuccotta', array[1,4,7]::smallint[], 100);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-bianche', '4 Formaggi', array['mozzarella','zola','edamer','grana']::text[], '12,00', null, 'quattro-formaggi', array[1,7]::smallint[], 110);

-- Calzoni
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('calzoni', 'Calzoni', 'Ripieni al forno', null, 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('calzoni', 'Bruciaculo', array['pomodoro','mozzarella','salsiccia-piccante','nduja','pomodorini','olio-piccante']::text[], '13,00', null, 'calzone-bruciaculo', array[1,7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('calzoni', 'Classico', array['pomodoro','mozzarella','prosciutto-cotto','funghi']::text[], '10,00', null, 'calzone-classico', array[1,7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('calzoni', 'Sfilatino', array['mozzarella','straccetti-cavallo','pecorino','pomodorini','emulsione-aglio-prezzemolo']::text[], '15,00', null, 'calzone-sfilatino', array[1,7]::smallint[], 20);

-- Pizze Classiche
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('pizze-classiche', 'Pizze Classiche', 'Le nostre pizze', null, 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Bismarck', array['pomodoro','mozzarella','prosciutto-cotto','uovo']::text[], '10,00', null, 'bismarck', array[1,3,7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Bufalina', array['pomodoro','mozzarella-bufala','basilico','olio-evo']::text[], '10,00', null, 'bufalina', array[1,7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Canadese', array['pomodoro','mozzarella','prosciutto-cotto','funghi','wurstel']::text[], '11,00', null, 'canadese', array[1,7]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Capricciosa', array['pomodoro','mozzarella','prosciutto-cotto','salsiccia','funghi','carciofi','olive','acciughe']::text[], '14,00', null, 'capricciosa', array[1,4,7]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Completa', array['pomodoro','mozzarella','sentimento-pizzaiolo']::text[], '15,00', null, 'completa', array[1,7]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Diavola', array['pomodoro','mozzarella','salsiccia-piccante']::text[], '9,00', null, 'diavola', array[1,7]::smallint[], 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Gormiti', array['pomodoro','mozzarella','wurstel','patatine-fritte']::text[], '11,00', null, 'gormiti', array[1,7,0]::smallint[], 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Isolana', array['pomodoro','mozzarella','salsiccia','pecorino']::text[], '11,00', null, 'isolana', array[1,7]::smallint[], 70);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Lucidone', array['pomodoro','mozzarella','pomodorini','rucola','grana']::text[], '12,00', null, 'lucidone', array[1,7]::smallint[], 80);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Margherita', array['pomodoro','mozzarella','basilico']::text[], '8,00', null, 'margherita', array[1,7]::smallint[], 90);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Marinara', array['doppio-pomodoro','pomodorini','olio-evo-aglio','origano']::text[], '7,00', null, 'marinara', array[1]::smallint[], 100);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Napoli', array['pomodoro','mozzarella','capperi','acciughe']::text[], '10,00', null, 'napoli', array[1,4,7]::smallint[], 110);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Parigi', array['pomodoro','mozzarella','prosciutto-crudo','panna']::text[], '12,00', null, 'parigi', array[1,7]::smallint[], 120);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Patatosa', array['pomodoro','mozzarella','patatine-fritte']::text[], '10,00', null, 'patatosa', array[1,7,0]::smallint[], 130);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Regina', array['pomodoro','mozzarella','prosciutto-cotto','funghi']::text[], '10,00', null, 'regina', array[1,7]::smallint[], 140);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Sarda', array['pomodoro','mozzarella','salsiccia','olive']::text[], '10,00', null, 'sarda', array[1,7]::smallint[], 150);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Schiacciatina', array['sale','olio-evo','origano']::text[], '5,00', null, 'schiacciatina', array[1]::smallint[], 160);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Toncip', array['pomodoro','mozzarella','tonno','cipolla']::text[], '12,00', null, 'toncip', array[1,4,7]::smallint[], 170);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', 'Vegetariana', array['pomodoro','mozzarella','zucchine','melanzane','peperoni']::text[], '12,00', null, 'vegetariana', array[1,7]::smallint[], 180);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('pizze-classiche', '4 Stagioni', array['pomodoro','mozzarella','prosciutto-cotto','funghi','carciofi','olive']::text[], '12,00', null, 'quattro-stagioni', array[1,7]::smallint[], 190);

-- Aggiunte
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('aggiunte', 'Aggiunte', 'Personalizza la pizza', null, 70);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aggiunte', 'Doppia Mozzarella', null, '1,50', null, null, array[7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aggiunte', 'Mozz. di Bufala · Burrata · Stracciatella', null, '4,00', null, null, array[7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aggiunte', 'Ricotta · Mozzarella Senza Lattosio', null, '2,00', null, null, array[7]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aggiunte', 'Altri Ingredienti', null, '1,00 – 6,00', null, null, null, 30);

-- Sostituzioni
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('sostituzioni', 'Sostituzioni', 'Su richiesta', null, 80);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sostituzioni', 'Mozzarella Senza Lattosio', null, '1,00', 'rispetto a quella STD', null, array[7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('sostituzioni', 'Pizza Senza Glutine', null, '2,00', null, null, null, 10);

-- Focacce 2.0
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('focacce', 'Focacce 2.0', 'Panini con impasto pizza', 'Il polpo e le carni (ad esclusione della cotoletta) vengono conditi con olio E.V.O. emulsionato all''aglio e prezzemolo — specificare nel caso di «non condimento». Salse a piacere: ketchup · maionese · senape · bbq · rosa · tabasco (le salse possono contenere 3 · 9 · 10 · 12).', 90);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('focacce', 'Cavallo Tig', array['fettina-cavallo','melanzane-fritte','pecorino']::text[], '12,00', null, null, array[1,7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('focacce', 'Milano', array['cotoletta-pollo','edamer','iceberg','pomodoro','prosciutto-cotto']::text[], '11,00', null, null, array[1,3,7,0]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('focacce', 'Nextburger', array['hamburger-manzo','stracciatella','rucola','pomodorini']::text[], '12,00', null, null, array[1,7]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('focacce', 'Octopus', array['insalata-polpo','rucola','pomodorini']::text[], '15,00', null, null, array[1,14]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('focacce', 'Pig', array['salsiccione','crema-pecorino','iceberg','pomodoro']::text[], '11,00', null, null, array[1,7]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('focacce', 'Tris', array['fettina-cavallo','funghi','brie']::text[], '11,00', null, null, array[1,7]::smallint[], 50);

-- Insalatone
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('insalatone', 'Insalatone', 'Fresca & abbondante', 'I piatti sono accompagnati dal pane della casa (1)', 100);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('insalatone', 'Ricca', array['pomodoro','iceberg','carote','mais','olive','tonno','mozzarella','uovo-sodo']::text[], '12,00', null, null, array[3,4,7]::smallint[], 0);

-- Primi Piatti
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('primi', 'Primi Piatti', 'Dalla cucina', 'I piatti sono accompagnati dal pane della casa (1)', 110);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('primi', 'Lasagna al Sugo Artigianale', array['con-ragu-carne']::text[], '13,00', null, null, array[1,3,7]::smallint[], 0);

-- Le Carni · Fritte
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('carni-fritte', 'Le Carni · Fritte', 'Le carni', null, 120);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-fritte', 'Cotoletta di Pollo Impanata', null, '10,00', 'home made', null, array[1,3,0]::smallint[], 0);

-- Le Carni · Classiche
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('carni-classiche', 'Le Carni · Classiche', 'Le carni', 'Le carni (ad esclusione della cotoletta) vengono servite con olio E.V.O. emulsionato all''aglio e prezzemolo — specificare nel caso di «non condimento». Si raccomanda di indicare il grado di cottura desiderato al momento dell''ordine.', 130);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-classiche', 'Cavallo', null, '10,00', 'fettine scelte', null, null, 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-classiche', 'Hamburger di Fassona', null, '10,00', null, null, null, 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-classiche', 'Petto di Pollo alla Griglia', null, '10,00', null, null, array[0]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-classiche', 'Salsiccia alla Griglia', null, '10,00', null, null, null, 30);

-- Le Carni · Speciali
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('carni-speciali', 'Le Carni · Speciali', 'Le carni', 'Le carni (ad esclusione della cotoletta) vengono servite con olio E.V.O. emulsionato all''aglio e prezzemolo — specificare nel caso di «non condimento». Si raccomanda di indicare il grado di cottura desiderato al momento dell''ordine.', 140);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-speciali', 'Costata di Manzo', null, '28,00', 'scottona · gr. 500', null, null, 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-speciali', 'Diaframma di Manzo', null, '15,00', 'parasangue', null, null, 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-speciali', 'Hamburger di Wagyu', null, '15,00', null, null, null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('carni-speciali', 'Picanha', null, '18,00', null, null, null, 30);

-- Contorni
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('contorni', 'Contorni', 'Da accompagnare', 'Le verdure grigliate sono condite con olio E.V.O. emulsionato all''aglio e prezzemolo — specificare nel caso di «non condimento». I piatti sono accompagnati dal pane della casa (1).', 150);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Caponata di Verdure', null, '9,00', null, null, null, 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Caprese', array['pomodoro','mozzarella-fior-di-latte','basilico']::text[], '8,00', null, null, array[7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Insalata Mista', array['iceberg','pomodoro','carote']::text[], '5,00', null, null, null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Melanzane Fritte', null, '6,00', null, null, array[1]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Patate al Forno', null, '6,00', null, null, null, 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Patatine Fritte', null, '5,00', null, null, array[0]::smallint[], 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Pomodorini con Rucola e Grana', null, '7,00', null, null, array[7]::smallint[], 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('contorni', 'Verdure Grigliate', array['zucchine','melanzane','peperoni']::text[], '7,00', null, null, null, 70);

-- Dessert della Casa
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('dessert', 'Dessert della Casa', 'Il finale', null, 160);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('dessert', 'Mascalzone alla Nutella', array['nutella','mascarpone','zucchero-velo']::text[], '10,00', null, null, array[1,6,7,8]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('dessert', 'Pizza alla Nutella', array['nutella','zucchero-velo']::text[], '9,00', null, null, array[1,6,7,8]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('dessert', 'Seadas Artigianale', array['miele-zucchero']::text[], '6,00', null, null, array[1,7]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('dessert', 'Tiramisù', null, '6,00', 'home made', null, array[1,3,7]::smallint[], 30);

-- Gelati e Semifreddi
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('gelati', 'Gelati e Semifreddi', 'Freddo & dolce', 'I gelati e i semifreddi possono contenere tracce di 1 · 3 · 5 · 6 · 8', 170);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('gelati', 'Cocco', null, '6,50', null, null, array[7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('gelati', 'Coppetta', array['coppa-gusti']::text[], '6,00', null, null, array[7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('gelati', 'Sorbetto al Limone', null, '4,00', null, null, null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('gelati', 'Sorbetto al Limone con Vodka', null, '5,00', null, null, null, 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('gelati', 'Tartufo Bianco', null, '6,00', null, null, array[7,8]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('gelati', 'Tartufo Nero', null, '6,00', null, null, array[7,8]::smallint[], 50);

-- Aperitivi
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('aperitivi', 'Aperitivi', 'Per iniziare', null, 180);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aperitivi', 'Aperol Spritz', null, '6,00', null, null, array[12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aperitivi', 'Campari Soda', null, '4,00', null, null, array[12]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('aperitivi', 'Crodino', null, '3,50', null, null, null, 20);

-- Bibite
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('bevande', 'Bibite', 'Da bere', null, 190);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Acqua Naturale', null, '1,50', 'bott. 0,5 LT', null, null, 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Acqua Frizzante', null, '1,50', 'bott. 0,5 LT', null, null, 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Coca-Cola', null, '3,00', 'lattina 0,33 LT', null, null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Coca-Cola Zero', null, '3,00', 'lattina 0,33 LT', null, null, 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Fanta', null, '3,00', 'lattina 0,33 LT', null, null, 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Sprite', null, '3,00', 'lattina 0,33 LT', null, null, 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Tè Lipton al Limone', null, '3,00', 'lattina 0,33 LT', null, null, 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bevande', 'Tè Lipton alla Pesca', null, '3,00', 'lattina 0,33 LT', null, null, 70);

-- Birre Classiche
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('birre', 'Birre Classiche', 'Alla spina e in bottiglia', 'Le birre contengono glutine (1) e solfiti (12).', 200);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre', 'Spina Moretti', null, '3,00 / 6,00', '0,20 LT / 0,40 LT', null, array[1,12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre', 'Ichnusa', null, '3,50', 'bott. 0,33 LT', null, array[1,12]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre', 'Ichnusa Non Filtrata', null, '4,00', 'bott. 0,33 LT', null, array[1,12]::smallint[], 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre', 'Ichnusa al Limone', null, '4,00', 'bott. 0,33 LT', null, array[1,12]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre', 'Heineken Imported', null, '4,00', 'bott. 0,33 LT', null, array[1,12]::smallint[], 40);

-- Birre Artigianali
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('birre-artigianali', 'Birre Artigianali', 'Selezione del birrificio', 'Le birre contengono glutine (1) e solfiti (12).', 210);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre-artigianali', 'Bastola — Flea', null, '6,00', 'Imperial Red Ale · alc 6,9% vol · bott. 0,33 LT', null, array[1,12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre-artigianali', 'Costanza — Flea', null, '6,00', 'Blonde Ale · alc 5,2% vol · bott. 0,33 LT', null, array[1,12]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('birre-artigianali', 'Ipazya — Nanumoru', null, '6,50', 'American IPA · alc 6,8% vol · bott. 0,33 LT', null, array[1,12]::smallint[], 20);

-- Vini della Casa
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('vini-casa', 'Vini della Casa', 'Argiolas', 'Vini e bollicine contengono solfiti (12).', 220);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-casa', 'Bianco', null, '2,50 / 3,50', 'Argiolas · alc 12% vol · bicchiere / ¼ lt', null, array[12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-casa', 'Rosso', null, '2,50 / 3,50', 'Argiolas · alc 13,5% vol · bicchiere / ¼ lt', null, array[12]::smallint[], 10);

-- Bollicine
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('bollicine', 'Bollicine', 'Le bollicine', 'Vini e bollicine contengono solfiti (12).', 230);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bollicine', 'Ca'' Bertaldo', null, '5,00 / 30,00', 'Valdobbiadene Prosecco Superiore DOCG Extra Dry · alc 11,5% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('bollicine', 'Centogemme', null, '4,00 / 22,00', 'Poderi Parpiniello · Torbato Brut DOC · alc 12,5% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 10);

-- Vini Bianchi
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('vini-bianchi', 'Vini Bianchi', 'Cantine di Sardegna', 'Vini e bollicine contengono solfiti (12).', 240);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-bianchi', 'Funtanaliras Oro', null, '5,00 / 25,00', 'C.S. Monti · Vermentino di Gallura DOCG · alc 12,5% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-bianchi', 'Karmis', null, '5,00 / 25,00', 'Cantina Contini · Isola dei Nuraghi IGT Vernaccia e Vermentino · alc 13% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-bianchi', 'Saxum', null, '4,00 / 22,00', 'Tenute La Burlona · Vermentino di Gallura DOCG · alc 12,5% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 20);

-- Vini Rossi
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('vini-rossi', 'Vini Rossi', 'Cantine di Sardegna', 'Vini e bollicine contengono solfiti (12).', 250);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-rossi', 'Buio', null, '5,00 / 25,00', 'Cantina Mesa · Carignano del Sulcis DOC · alc 14% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-rossi', 'Fieli', null, '4,00 / 22,00', 'Vigneti Zanatta · Carignano Isola dei Nuraghi IGT · alc 13,5% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('vini-rossi', 'Salana', null, '4,00 / 22,00', 'Vigneti Zanatta · Cannonau di Sardegna DOC · alc 13,5% vol · bicchiere / bottiglia 0,75 lt', null, array[12]::smallint[], 20);

-- Caffetteria
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('caffetteria', 'Caffetteria', 'Dopo il pasto', null, 260);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè Espresso · Macchiato', null, '1,50', null, null, array[7]::smallint[], 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè Dek · Macchiato', null, '2,00', null, null, array[7]::smallint[], 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè Americano', null, '2,00', null, null, null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè al Ginseng', null, '2,00', null, null, array[7]::smallint[], 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè d''Orzo', null, '2,00', null, null, array[1]::smallint[], 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè Corretto', null, '2,00', null, null, null, 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Caffè Corretto con Grappa', null, '2,50', null, null, null, 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Cappuccino', null, '2,00', null, null, array[7]::smallint[], 70);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Cappuccino Dek', null, '2,50', null, null, array[7]::smallint[], 80);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('caffetteria', 'Tè · Tisana · Camomilla', null, '2,00', null, null, null, 90);

-- Amari e Digestivi
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('amari', 'Amari e Digestivi', 'Per chiudere', null, 270);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Filu ''e Ferru', null, '4,00', 'dalla Sardegna', null, null, 0);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Limoncino', null, '4,00', 'dalla Sardegna', null, null, 10);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Mirto', null, '4,00', 'dalla Sardegna', null, null, 20);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Amaro del Capo', null, '4,00', null, null, null, 30);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Averna', null, '4,00', null, null, null, 40);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Brancamenta', null, '4,00', null, null, null, 50);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Cynar', null, '4,00', null, null, null, 60);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Grappa Barricata', null, '5,00', null, null, null, 70);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Grappa Bianca', null, '4,50', null, null, null, 80);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Liquirizia', null, '4,00', null, null, null, 90);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Montenegro', null, '4,00', null, null, null, 100);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Ramazzotti', null, '4,00', null, null, null, 110);
insert into public.menu_items (category_id, name, ing, price, note, slug, allergens, sort) values ('amari', 'Sambuca', null, '4,00', null, null, null, 120);

commit;
