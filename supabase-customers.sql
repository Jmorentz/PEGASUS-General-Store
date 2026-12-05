-- Customers tab in Admin.
-- Two functions that only a signed-in admin can use:
--   admin_customers()            lists customer accounts and people who ordered,
--                                matched by email, with order counts and spend.
--   admin_delete_customer(id)    removes a customer's account (their sign-in).
--                                Their past orders stay, so sales figures stay right.
-- Admin accounts are never listed or deleted here.
-- Run once in Supabase > SQL Editor. Safe to run again.

create or replace function public.admin_customers()
returns table (
  user_id         uuid,
  email           text,
  name            text,
  phone           text,
  has_account     boolean,
  confirmed       boolean,
  joined_at       timestamptz,
  last_sign_in_at timestamptz,
  order_count     bigint,
  collected_total numeric,
  last_order_at   timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Only admins can list customers.' using errcode = '42501';
  end if;

  return query
  with o as (
    select
      lower(trim(ord.email)) as em,
      count(*) as n,
      coalesce(sum(ord.total::numeric) filter (where ord.status = 'collected'), 0) as spent,
      max(ord.created_at) as last_at,
      (array_agg(ord.customer_name order by ord.created_at desc))[1]::text as last_name,
      (array_agg(ord.phone order by ord.created_at desc))[1]::text as last_phone
    from public.orders ord
    where ord.email is not null and trim(ord.email) <> ''
    group by 1
  ),
  u as (
    select
      usr.id,
      lower(usr.email::text) as em,
      usr.raw_user_meta_data ->> 'name' as nm,
      usr.created_at,
      usr.email_confirmed_at,
      usr.last_sign_in_at,
      coalesce(usr.raw_app_meta_data ->> 'role', '') as role
    from auth.users usr
  )
  select
    u.id,
    coalesce(u.em, o.em),
    coalesce(nullif(u.nm, ''), o.last_name),
    o.last_phone,
    u.id is not null,
    u.email_confirmed_at is not null,
    u.created_at,
    u.last_sign_in_at,
    coalesce(o.n, 0),
    coalesce(o.spent, 0),
    o.last_at
  from u
  full join o on o.em = u.em
  where coalesce(u.role, '') <> 'admin'
  order by coalesce(o.last_at, u.created_at) desc nulls last;
end;
$$;

create or replace function public.admin_delete_customer(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Only admins can delete customers.' using errcode = '42501';
  end if;
  if exists (
    select 1 from auth.users
    where id = target and coalesce(raw_app_meta_data ->> 'role', '') = 'admin'
  ) then
    raise exception 'Admin accounts can''t be deleted here.';
  end if;
  delete from auth.users where id = target;
  if not found then
    raise exception 'That account was not found.';
  end if;
end;
$$;

revoke all on function public.admin_customers() from public, anon;
revoke all on function public.admin_delete_customer(uuid) from public, anon;
grant execute on function public.admin_customers() to authenticated;
grant execute on function public.admin_delete_customer(uuid) to authenticated;
