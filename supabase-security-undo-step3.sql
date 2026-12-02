-- ============================================================================
-- Pegasus General Store: UNDO security fix step 3
-- ----------------------------------------------------------------------------
-- Puts back the table rules exactly as they were on 2026-12-02 (read from the
-- live project), if step 3 breaks something. These old rules are NOT safe for
-- launch: anyone can change products and read orders.
-- Storage (product image) rules are put back as they were too.
-- ============================================================================

begin;

drop policy if exists "Products admin write" on public.products;
drop policy if exists "Public write products" on public.products;
create policy "Public write products"
  on public.products for all
  to public
  using (true)
  with check (true);

drop policy if exists "Suppliers admin write" on public.suppliers;
create policy "Suppliers admin write"
  on public.suppliers for all
  to public
  using (((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin');

drop policy if exists "Store settings admin write" on public.store_settings;
create policy "Store settings admin write"
  on public.store_settings for all
  to public
  using (((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin');

drop policy if exists "Anyone can place an order" on public.orders;
drop policy if exists "Admin reads orders" on public.orders;
drop policy if exists "Customer reads own orders" on public.orders;
drop policy if exists "Admin updates orders" on public.orders;
drop policy if exists "Public insert orders" on public.orders;
drop policy if exists "Public read orders" on public.orders;
create policy "Public insert orders"
  on public.orders for insert
  to public
  with check (true);
create policy "Public read orders"
  on public.orders for select
  to public
  using (true);

-- Storage rules exactly as read from the live project on 2026-12-02.
drop policy if exists "Product images admin upload" on storage.objects;
create policy "Product images admin upload"
  on storage.objects for insert
  to public
  with check (
    bucket_id = 'product-images'
    and ((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin'
  );

drop policy if exists "Product images admin update" on storage.objects;
create policy "Product images admin update"
  on storage.objects for update
  to public
  using (
    bucket_id = 'product-images'
    and ((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin'
  );

drop policy if exists "Product images admin delete" on storage.objects;
create policy "Product images admin delete"
  on storage.objects for delete
  to public
  using (
    bucket_id = 'product-images'
    and ((auth.jwt() -> 'user_metadata') ->> 'role') = 'admin'
  );

commit;
