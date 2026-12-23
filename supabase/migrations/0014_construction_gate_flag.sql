-- ============================================================
-- SpabiNext — flaga bramki „strona w budowie" (super panel /strx)
-- Uruchom w Supabase: SQL Editor → wklej CAŁOŚĆ → Run
-- (wymaga wcześniej 0013_allergens_settings.sql — tabela site_settings)
-- ============================================================

-- true = bramka z hasłem aktywna (stan obecny); false = strona publiczna.
insert into public.site_settings (key, value)
  values ('construction_gate', 'true'::jsonb)
  on conflict (key) do nothing;
