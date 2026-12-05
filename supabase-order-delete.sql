-- Let an admin permanently delete an order, but only once it is marked
-- 'cancelled'. Customers and visitors still can't delete anything.
-- Run once in Supabase > SQL Editor. Safe to run again.
drop policy if exists "Admin deletes cancelled orders" on public.orders;

create policy "Admin deletes cancelled orders"
  on public.orders for delete
  to authenticated
  using (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and status = 'cancelled'
  );
