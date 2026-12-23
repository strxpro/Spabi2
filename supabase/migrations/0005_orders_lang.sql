-- SpabiNext — język zamówienia (do e-maili w odpowiednim języku)
-- Uruchom w Supabase SQL Editor po orders.sql

alter table public.orders add column if not exists lang text;
