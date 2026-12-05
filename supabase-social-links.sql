-- Adds a place to save the store's social media links (Admin > Store tab).
-- Run once in Supabase > SQL Editor BEFORE the website change that uses it
-- goes live. Safe to run twice. Existing rows keep all their values.
alter table public.store_settings add column if not exists social jsonb;
