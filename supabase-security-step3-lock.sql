-- ============================================================================
-- Pegasus General Store: security fix, STEP 3 of 3 (lock the tables)
-- ----------------------------------------------------------------------------
-- Run ONLY after step 1 has been run, the real admin has app_metadata role
-- 'admin', and the new website code (step 2) is live.
-- If something goes wrong, supabase-security-undo-step3.sql puts the old
-- rules back.
--
-- After this:
--   products, suppliers, store_settings: everyone can read; only an admin
--     (app_metadata role 'admin') can add, change or delete.
--   orders: anyone can place a new order; a signed-in customer can read their
--     own orders; only an admin can read all orders or change their status.
--   product images: everyone can view; only an admin can upload or delete.
-- ============================================================================

begin;

-- products ------------------------------------------------------------------
drop policy if exists "Public write products" on public.products;
drop policy if exists "Products admin write" on public.products;
create policy "Products admin write"
  on public.products for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- suppliers -----------------------------------------------------------------
drop policy if exists "Suppliers admin write" on public.suppliers;
drop policy if exists "suppliers: admin write" on public.suppliers;
create policy "Suppliers admin write"
  on public.suppliers for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- store_settings ------------------------------------------------------------
drop policy if exists "Store settings admin write" on public.store_settings;
drop policy if exists "store_settings: admin write" on public.store_settings;
create policy "Store settings admin write"
  on public.store_settings for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- orders --------------------------------------------------------------------
drop policy if exists "Public read orders" on public.orders;
drop policy if exists "Public insert orders" on public.orders;
drop policy if exists "Anyone can place an order" on public.orders;
drop policy if exists "Admin reads orders" on public.orders;
drop policy if exists "Customer reads own orders" on public.orders;
drop policy if exists "Admin updates orders" on public.orders;

create policy "Anyone can place an order"
  on public.orders for insert
  to anon, authenticated
  with check (status = 'pending' and confirmation_emailed_at is null);

create policy "Admin reads orders"
  on public.orders for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Customer reads own orders"
  on public.orders for select
  to authenticated
  using (email is not null and lower(email) = lower(auth.jwt() ->> 'email'));

create policy "Admin updates orders"
  on public.orders for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- product images (Supabase Storage) -----------------------------------------
-- Live policy names (checked 2026-12-02): "Product images admin upload",
-- "... admin update", "... admin delete" and "... public read" (left as is).
drop policy if exists "product-images: admin upload" on storage.objects;
drop policy if exists "product-images: admin delete" on storage.objects;

drop policy if exists "Product images admin upload" on storage.objects;
create policy "Product images admin upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Product images admin update" on storage.objects;
create policy "Product images admin update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'product-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Product images admin delete" on storage.objects;
create policy "Product images admin delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

commit;
