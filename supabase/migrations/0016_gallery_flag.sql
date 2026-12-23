-- ============================================================
-- SpabiNext — GALERIA ZDJĘĆ na stronie głównej (super panel /strx)
-- Uruchom w Supabase: SQL Editor → wklej CAŁOŚĆ → Run
-- (wymaga wcześniej 0013_allergens_settings.sql — tabela site_settings)
-- ============================================================

-- false = sekcja z karuzelą zdjęć jest UKRYTA (kod zostaje w projekcie).
-- Włącza się jednym guzikiem w /strx, bez deployu.
insert into public.site_settings (key, value)
  values ('gallery_enabled', 'false'::jsonb)
  on conflict (key) do nothing;

-- Lista adresów zdjęć karuzeli (tablica JSON stringów).
-- Pusta = strona pokazuje domyślny zestaw z /public/pizza.
-- Zdjęcia dodaje się w /strx → „Zdjęcia galerii" (jeden adres na linię).
insert into public.site_settings (key, value)
  values ('gallery_photos', '[]'::jsonb)
  on conflict (key) do nothing;
