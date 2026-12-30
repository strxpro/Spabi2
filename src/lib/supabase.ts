"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEMO, PREVIEW, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabaseConfig";

/** Klient Supabase w przeglądarce (klucz publiczny). W podglądzie offline: null. */
export const supabase: SupabaseClient | null = PREVIEW || DEMO
  ? null
  : createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false } });

export const supabaseConfigured = supabase !== null;
