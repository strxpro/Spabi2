-- ============================================================
-- SpabiNext — panel admina: edytowalne MENU + WIADOMOŚCI
-- Uruchom w Supabase: SQL Editor → wklej CAŁOŚĆ → Run
-- ============================================================

-- Kategorie menu
create table if not exists public.menu_categories (
  id text primary key,
  title text not null,
  kicker text,
  footnote text,
  sort integer not null default 0
);

-- Pozycje menu (ing = tokeny składników → auto-tłumaczenie na 6 języków)
create table if not exists public.menu_items (
  id bigint generated always as identity primary key,
  category_id text not null references public.menu_categories(id) on delete cascade,
  name text not null,
  ing text[],
  price text,
  note text,
  slug text unique,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Wiadomości od klientów
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  name text,
  email text,
  phone text,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.messages enable row level security;

-- Menu: każdy może CZYTAĆ (strona), zapis tylko service_role (panel admina)
drop policy if exists "menu cats public read" on public.menu_categories;
create policy "menu cats public read" on public.menu_categories
  for select to anon, authenticated using (true);

drop policy if exists "menu items public read" on public.menu_items;
create policy "menu items public read" on public.menu_items
  for select to anon, authenticated using (true);

-- Wiadomości: każdy może WYSŁAĆ, czyta tylko service_role
drop policy if exists "messages public insert" on public.messages;
create policy "messages public insert" on public.messages
  for insert to anon, authenticated with check (true);

-- ============================================================
-- SEED: obecna karta Spabi Express
-- ============================================================
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('classiche', 'Pizze Classiche', 'Le pizze', null, 0) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('bianche', 'Pizze Bianche', 'Senza pomodoro', null, 10) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('speciali', 'Pizze Speciali', 'Le nostre firme', null, 20) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('calzoni', 'Calzoni', 'Ripieni al forno', null, 30) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('focacce-classic', 'Focacce "Classic"', 'Panini & focacce', null, 40) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('focacce-special', 'Focacce "Special 2.0"', 'Selvaggina', 'Salse a scelta: BBQ · Ketchup · Maionese · Rosa · Senape', 50) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('hamburgeria', 'Hamburgeria "Special Selection"', 'Con contorno · Gr. 200', null, 60) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('combinati', 'Piatti Combinati', 'Con contorno', null, 70) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('insalatona', 'Insalatona', 'Fresca & abbondante', null, 80) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('contorni', 'Contorni', 'Da accompagnare', null, 90) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('dolci', 'Dolci', 'Il finale', 'Aggiunta di Smarties / granella di nocciola · € 1,50', 100) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('bevande', 'Bevande', 'Da bere', null, 110) on conflict (id) do nothing;
insert into public.menu_categories (id, title, kicker, footnote, sort) values ('aggiunte', 'Aggiunte & Variazioni', 'Personalizza', null, 120) on conflict (id) do nothing;

insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Bismarck', array['pomodoro','mozzarella','prosciutto-cotto','uovo']::text[], '9,00', null, 'bismarck', 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Bufalina', array['pomodoro','mozzarella-bufala','basilico','olio-evo']::text[], '9,00', null, 'bufalina', 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Canadese', array['pomodoro','mozzarella','prosciutto-cotto','funghi','wurstel']::text[], '10,00', null, 'canadese', 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Capricciosa', array['pomodoro','mozzarella','prosciutto-cotto','funghi','carciofi','olive','salsiccia','acciughe']::text[], '13,00', null, 'capricciosa', 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Diavola', array['pomodoro','mozzarella','salsiccia-piccante']::text[], '8,00', null, 'diavola', 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Gormiti', array['pomodoro','mozzarella','wurstel','patatine-fritte']::text[], '9,50', null, 'gormiti', 50) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Isolana', array['pomodoro','mozzarella','salsiccia','peretta']::text[], '9,00', null, 'isolana', 60) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Margherita', array['pomodoro','mozzarella']::text[], '6,00', null, 'margherita', 70) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Marinara', array['pomodoro','aglio','origano']::text[], '5,00', null, 'marinara', 80) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Napoli', array['pomodoro','mozzarella','acciughe','capperi']::text[], '9,00', null, 'napoli', 90) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Parigina', array['pomodoro','mozzarella','panna','prosciutto-crudo']::text[], '10,00', null, 'parigina', 100) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Patatosa', array['pomodoro','mozzarella','patatine-fritte']::text[], '8,00', null, 'patatosa', 110) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Regina', array['pomodoro','mozzarella','prosciutto-cotto','funghi']::text[], '9,00', null, 'regina', 120) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Sarda', array['pomodoro','mozzarella','salsiccia','olive']::text[], '9,00', null, 'sarda', 130) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Schiacciatina', array['olio-evo','sale','origano']::text[], '3,00', null, 'schiacciatina', 140) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Toncip', array['pomodoro','mozzarella','tonno','cipolla']::text[], '9,50', null, 'toncip', 150) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', 'Vegetariana', array['pomodoro','mozzarella','melanzane','zucchine','peperoni']::text[], '11,00', null, 'vegetariana', 160) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', '4 Formaggi', array['pomodoro','mozzarella','zola','edamer','grana']::text[], '11,00', null, 'quattro-formaggi', 170) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('classiche', '4 Stagioni', array['pomodoro','mozzarella','prosciutto-cotto','funghi','carciofi','olive']::text[], '12,00', null, 'quattro-stagioni', 180) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'A Simo''', array['mozzarella','favette','peretta','salsiccia-fresca']::text[], '12,00', null, 'a-simo', 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Carbonara', array['mozzarella','uovo','pancetta','grana']::text[], '10,00', null, 'carbonara', 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Italia', array['mozzarella','mozzarella-bufala','pomodorini','rucola']::text[], '12,00', null, 'italia', 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Monzon', array['mozzarella','prosciutto-cotto','brie','fiori-zucca']::text[], '11,00', null, 'monzon', 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Muzzaro', array['mozzarella','carciofi','bottarga']::text[], '11,00', null, 'muzzaro', 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Norvegese', array['mozzarella','salmone','ricotta','panna']::text[], '11,00', null, 'norvegese', 50) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Porcellina', array['mozzarella','mozzarella-bufala','porcini','grana']::text[], '12,00', null, 'porcellina', 60) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Zio Mondo', array['mozzarella','favette','crema-cacio-pepe','pancetta']::text[], '12,00', null, 'zio-mondo', 70) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Zuccotta', array['mozzarella','acciughe','fiori-zucca']::text[], '11,00', null, 'zuccotta', 80) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bianche', 'Zio Paul', array['mozzarella','ricotta','acciughe','olive','pomodorini']::text[], '12,00', null, 'zio-paul', 90) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Amatriciana', array['pomodoro','mozzarella','pancetta','peretta']::text[], '9,50', null, 'amatriciana', 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Caccia Grossa', array['pomodoro','mozzarella','mozzarella-bufala','prosciutto-cinghiale']::text[], '13,00', null, 'caccia-grossa', 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Chilivani', array['pomodoro','mozzarella','straccetti-cavallo','rucola','grana']::text[], '13,00', null, 'chilivani', 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Completa', array['pomodoro','mozzarella','tutto-un-po']::text[], '13,00', null, 'completa', 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Facocero', array['pomodoro','mozzarella','stracciatella','prosciutto-cinghiale','pomodorini']::text[], '13,00', null, 'facocero', 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Fiffiii', array['pomodoro','mozzarella','brie','porcini']::text[], '9,50', null, 'fiffiii', 50) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Lucidone', array['pomodoro','mozzarella','pomodorini','rucola','grana']::text[], '10,00', null, 'lucidone', 60) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Pippo', array['pomodoro','mozzarella','salsiccia','melanzane','patatine-fritte']::text[], '11,00', null, 'pippo', 70) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Polciu', array['pomodoro','mozzarella','prosciutto-cotto','salsiccia','pancetta','wurstel']::text[], '11,00', null, 'polciu', 80) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Rustica', array['pomodoro','mozzarella','funghi','brie','speck']::text[], '11,00', null, 'rustica', 90) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Spabi', array['pomodoro','mozzarella','porcini','zola','speck']::text[], '11,00', null, 'spabi', 100) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Stracca', array['pomodoro','mozzarella','stracciatella','prosciutto-crudo','pomodorini']::text[], '12,00', null, 'stracca', 110) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('speciali', 'Tex', array['pomodoro','mozzarella','zola','salsiccia','pancetta','wurstel','patatine-fritte','grana']::text[], '13,00', null, 'tex', 120) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('calzoni', 'Bruciaculo', array['pomodoro','mozzarella','salsiccia-piccante','olio-piccante']::text[], '8,00', null, 'calzone-bruciaculo', 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('calzoni', 'Cheese', array['pomodoro','mozzarella','zola','edamer','grana']::text[], '11,00', null, 'calzone-cheese', 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('calzoni', 'Classico', array['pomodoro','mozzarella','prosciutto-cotto','funghi']::text[], '9,00', null, 'calzone-classico', 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-classic', 'Cheeseburger', array['hamburger-manzo','edamer','pomodoro','iceberg']::text[], '9,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-classic', 'Hamburger Classico', array['hamburger-manzo','pomodoro','iceberg']::text[], '8,00', null, null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-classic', 'Kaiser', array['wurstel','edamer','patatine-fritte']::text[], '9,00', null, null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-classic', 'Milano', array['cotoletta-pollo','prosciutto-cotto','edamer','pomodoro','iceberg']::text[], '10,00', null, null, 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-classic', 'Salsiccione', array['hamburger-salsiccia','peretta','cipolla']::text[], '10,00', null, null, 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-classic', 'Tris', array['straccetti-cavallo','funghi','brie']::text[], '10,00', null, null, 50) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-special', 'Boar', array['hamburger-cinghiale','funghi','zola','bacon','crema-cacio-pepe','rucola']::text[], '14,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-special', 'Kangaroo', array['hamburger-canguro','pomodoro','cipolla-caramellata','peretta','rucola']::text[], '14,00', null, null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-special', 'Lamburger', array['hamburger-agnello','pomodoro','uovo','peretta','patatine-fritte']::text[], '14,00', null, null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-special', 'Tatanka', array['hamburger-bisonte','pomodoro','iceberg','uovo','cheddar','bacon']::text[], '14,00', null, null, 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('focacce-special', 'Venison', array['hamburger-cervo','pomodoro','iceberg','zola','cipolla-caramellata']::text[], '14,00', null, null, 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('hamburgeria', 'Hamburger di Agnello', null, '15,00', 'Gr. 200', null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('hamburgeria', 'Hamburger di Bisonte', null, '15,00', 'Gr. 200', null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('hamburgeria', 'Hamburger di Canguro', null, '15,00', 'Gr. 200', null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('hamburgeria', 'Hamburger di Cervo', null, '15,00', 'Gr. 200', null, 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('hamburgeria', 'Hamburger di Cinghiale', null, '15,00', 'Gr. 200', null, 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('combinati', 'Cotoletta di Pollo', null, '13,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('combinati', 'Fettine Scelte di Cavallo', null, '13,00', null, null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('combinati', 'Hamburger di Manzo', null, '13,00', null, null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('combinati', 'Hamburger di Salsiccia', null, '13,00', null, null, 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('combinati', 'Hamburger Vegetale', null, '13,00', null, null, 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('combinati', 'Petto di Pollo', null, '13,00', null, null, 50) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('insalatona', 'Completa', array['iceberg','pomodoro','carote','olive','mais','tonno','mozzarella']::text[], '10,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('contorni', 'Insalata Caprese', array['pomodoro','mozzarella','basilico']::text[], '8,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('contorni', 'Insalata Mista', array['iceberg','pomodoro','carote']::text[], '6,00', null, null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('contorni', 'Patatine Fritte', array['classiche-rustiche']::text[], '4,00', null, null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('contorni', 'Verdure Grigliate', array['melanzane','zucchine','peperoni']::text[], '8,00', null, null, 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('contorni', 'Verdurine in Pastella', array['mix-verdurine']::text[], '5,00', null, null, 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('dolci', 'Seadas', array['zucchero-miele']::text[], '6,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('dolci', 'Pizza alla Nutella', null, '7,00', null, null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('dolci', 'Calzone alla Nutella', null, '7,00', null, null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'Acqua Naturale', null, '1,50', '½ L', null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'Acqua Gassata', null, '1,50', '½ L', null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'Coca Cola', null, '3,00', '0,33 L', null, 20) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'Coca Cola Zero', null, '3,00', '0,33 L', null, 30) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'Fanta', null, '3,00', '0,33 L', null, 40) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'Sprite', null, '3,00', '0,33 L', null, 50) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'The Lipton al Limone', null, '3,00', '0,33 L', null, 60) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('bevande', 'The Lipton alla Pesca', null, '3,00', '0,33 L', null, 70) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('aggiunte', 'Ingredienti Vari', array['a-scelta']::text[], '2,00 – 5,00', null, null, 0) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('aggiunte', 'Mozz. di Bufala & Stracciatella', null, '4,00', null, null, 10) on conflict do nothing;
insert into public.menu_items (category_id, name, ing, price, note, slug, sort) values ('aggiunte', 'Cambio con Mozz. senza lattosio', null, '1,00', null, null, 20) on conflict do nothing;