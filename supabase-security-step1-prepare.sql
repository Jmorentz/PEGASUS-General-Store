-- ============================================================================
-- Pegasus General Store: security fix, STEP 1 of 3 (prepare)
-- ----------------------------------------------------------------------------
-- Safe to run while the current site is live: it changes no access rules.
-- It adds what the new code needs, so the code can go live in step 2:
--   * a column recording when an order's confirmation email was sent
--   * a function the order-email service uses to look up a new order once
-- Run it in the Supabase SQL editor. Running it twice does no harm.
-- Then mark the real admin account(s): see the end of this file.
-- ============================================================================

alter table public.orders add column if not exists short_reference text;
alter table public.orders add column if not exists confirmation_emailed_at timestamptz;

-- Returns a just-placed order (within 15 minutes) and marks its confirmation
-- as sent, so each order can trigger the confirmation email only once. The
-- order id is a long random code that only the person who placed it knows.
create or replace function public.claim_order_confirmation(p_order_id uuid)
returns setof public.orders
language sql
security definer
set search_path = ''
as $$
  update public.orders o
     set confirmation_emailed_at = now()
   where o.id = p_order_id
     and o.confirmation_emailed_at is null
     and o.created_at > now() - interval '15 minutes'
  returning o.*;
$$;

revoke all on function public.claim_order_confirmation(uuid) from public;
grant execute on function public.claim_order_confirmation(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Admin accounts. Admin rights move to app_metadata, which only the project
-- owner can change (users can change their own user_metadata, which is why the
-- old check was unsafe). Run the next query on its own first to see which
-- accounts currently claim to be admin:
--
--   select email, created_at, last_sign_in_at
--   from auth.users
--   where raw_user_meta_data ->> 'role' = 'admin'
--   order by created_at;
--
-- Then, for each REAL admin, put their email address in place of
-- ADMIN-EMAIL-HERE and run:
--
--   update auth.users
--      set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
--                              || '{"role": "admin"}'::jsonb
--    where lower(email) = lower('ADMIN-EMAIL-HERE');
--
-- The admin must then sign out of the website and sign in again.
-- ============================================================================
