-- Who gets the store's emails, edited in Admin > Email notifications.
--
-- The addresses are private, so they live in the "private" schema, which the
-- public API can't reach. Only these functions can touch them:
--   admin_notifications()             signed-in admins: see the list
--   admin_save_notification(...)      signed-in admins: add or change a person
--   admin_remove_notification(...)    signed-in admins: remove a person
--   notification_recipients(...)      the website and the Monday reminder job,
--                                     which must send the random list key
-- The database keeps only a fingerprint (hash) of the key, never the key.
--
-- Run in Supabase > SQL Editor. The result shows the list key ONCE: copy it
-- into Cloudflare as the secret NOTIFY_LIST_KEY (the Pages project and the
-- pegasus-site-check Worker). Running this again keeps the list and the key.
-- To make a new key: run  delete from private.notification_key;  and then
-- run this script again, and replace the secret in both places.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.notification_recipients (
  email      text primary key check (email = lower(email)),
  orders     boolean not null default false,
  reminder   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists private.notification_key (
  id               boolean primary key default true check (id),
  key_hash         text not null,
  orders_read_at   timestamptz,
  reminder_read_at timestamptz
);

alter table private.notification_recipients enable row level security;
alter table private.notification_key enable row level security;
revoke all on private.notification_recipients, private.notification_key
  from public, anon, authenticated;

-- The list, and when the website and the reminder job last read it.
create or replace function public.admin_notifications()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Only admins can see this list.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
        'email', r.email, 'orders', r.orders, 'reminder', r.reminder)
        order by r.created_at, r.email)
      from private.notification_recipients r), '[]'::jsonb),
    'orders_read_at', (select k.orders_read_at from private.notification_key k),
    'reminder_read_at', (select k.reminder_read_at from private.notification_key k)
  );
end;
$$;

create or replace function public.admin_save_notification(
  p_email text, p_orders boolean, p_reminder boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Only admins can change this list.' using errcode = '42501';
  end if;
  if length(v_email) > 254
     or v_email !~ '^[^[:space:]@,;<>"]+@[^[:space:]@,;<>"]+[.][^[:space:]@,;<>"]+$' then
    raise exception 'That doesn''t look like an email address.';
  end if;

  -- One change at a time, so two admins can't each remove the other's last person.
  lock table private.notification_recipients in share row exclusive mode;

  insert into private.notification_recipients (email, orders, reminder)
  values (v_email, coalesce(p_orders, false), coalesce(p_reminder, false))
  on conflict (email) do update
    set orders = excluded.orders, reminder = excluded.reminder;

  if (select count(*) from private.notification_recipients) > 20 then
    raise exception 'The list is full (20 people). Remove someone first.';
  end if;
  if not exists (select 1 from private.notification_recipients where orders) then
    raise exception 'At least one person must get new orders and website messages.';
  end if;
end;
$$;

create or replace function public.admin_remove_notification(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Only admins can change this list.' using errcode = '42501';
  end if;
  lock table private.notification_recipients in share row exclusive mode;
  delete from private.notification_recipients
    where email = lower(trim(coalesce(p_email, '')));
  if not found then
    raise exception 'That person is not on the list.';
  end if;
  if not exists (select 1 from private.notification_recipients where orders) then
    raise exception 'At least one person must get new orders and website messages.';
  end if;
end;
$$;

-- For the website (p_kind 'orders') and the reminder job ('reminder').
-- Returns {"configured": false} while the list is empty, so the caller uses
-- the addresses saved in Cloudflare instead.
create or replace function public.notification_recipients(p_kind text, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind is null or p_kind not in ('orders', 'reminder') then
    raise exception 'Unknown list.';
  end if;
  if not exists (
    select 1 from private.notification_key
    where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')
  ) then
    raise exception 'Wrong list key.' using errcode = '42501';
  end if;

  update private.notification_key
    set orders_read_at   = case when p_kind = 'orders'   then now() else orders_read_at end,
        reminder_read_at = case when p_kind = 'reminder' then now() else reminder_read_at end
    where id;

  return jsonb_build_object(
    'configured', exists (select 1 from private.notification_recipients),
    'emails', coalesce((
      select jsonb_agg(r.email order by r.created_at, r.email)
      from private.notification_recipients r
      where case when p_kind = 'orders' then r.orders else r.reminder end), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_notifications() from public, anon;
revoke all on function public.admin_save_notification(text, boolean, boolean) from public, anon;
revoke all on function public.admin_remove_notification(text) from public, anon;
grant execute on function public.admin_notifications() to authenticated;
grant execute on function public.admin_save_notification(text, boolean, boolean) to authenticated;
grant execute on function public.admin_remove_notification(text) to authenticated;
revoke all on function public.notification_recipients(text, text) from public;
grant execute on function public.notification_recipients(text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- Makes the key the first time and shows it once.
with fresh as (
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as k
), saved as (
  insert into private.notification_key (key_hash)
  select encode(sha256(convert_to(k, 'UTF8')), 'hex') from fresh
  on conflict (id) do nothing
  returning id
)
select case when exists (select 1 from saved)
  then (select k from fresh)
  else 'Already set up. Your existing key still works.'
end as notify_list_key;
