import { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { customersApi } from '@/api/client';

const DAY_MS = 24 * 60 * 60 * 1000;
const money = (n) => `$${Number(n || 0).toFixed(2)}`;

function fmtDay(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Orders and sales over a period. Sales count only collected orders,
// because customers pay when they collect.
export function orderStats(orders, days, now = Date.now()) {
  const since = days ? now - days * DAY_MS : -Infinity;
  const inPeriod = orders.filter((o) => new Date(o.created_at).getTime() >= since);
  const live = inPeriod.filter((o) => o.status !== 'cancelled');
  const collected = inPeriod.filter((o) => o.status === 'collected');
  return {
    orders: live.length,
    sales: collected.reduce((sum, o) => sum + Number(o.total || 0), 0),
  };
}

function Stat({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-stone/15 bg-linen p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-stone">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold text-forest">{value}</p>
      {note && <p className="mt-1 text-xs text-stone">{note}</p>}
    </div>
  );
}

export default function CustomersTab({ orders }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    setMessage('');
    customersApi.list()
      .then(setCustomers)
      .catch((error) => { setCustomers([]); setMessage(`Customers couldn't be loaded — ${error.message}`); })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const periods = useMemo(() => [
    ['Last 7 days', orderStats(orders, 7)],
    ['Last 30 days', orderStats(orders, 30)],
    ['All time', orderStats(orders, 0)],
  ], [orders]);
  const waiting = orders.filter((o) => ['pending', 'confirmed', 'ready'].includes(o.status)).length;
  const accounts = customers.filter((c) => c.has_account).length;

  const shown = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [c.name, c.email, c.phone].some((v) => String(v || '').toLowerCase().includes(q));
  });

  const removeAccount = async (c) => {
    if (!window.confirm(`Delete the account for ${c.name || c.email}? They won't be able to sign in. Their past orders stay. This can't be undone.`)) return;
    try {
      await customersApi.removeAccount(c.user_id);
      setMessage(`The account for ${c.email} was deleted.`);
      load();
    } catch (error) {
      setMessage(`The account couldn't be deleted — ${error.message}`);
    }
  };

  return (
    <section className="rounded-3xl border border-stone/15 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-harvest">How we&apos;re doing</p>
          <h2 className="mt-2 font-heading text-2xl font-bold">Customers</h2>
        </div>
        <button type="button" onClick={load} className="rounded-full border border-stone/20 px-4 py-2 text-sm font-semibold text-forest hover:border-harvest">Refresh</button>
      </div>

      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        {periods.map(([label, s]) => (
          <Stat key={label} label={label} value={`${s.orders} order${s.orders === 1 ? '' : 's'}`} note={`${money(s.sales)} collected`} />
        ))}
      </div>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        <Stat label="Waiting now" value={waiting} note="Pending, confirmed or ready" />
        <Stat label="Customer accounts" value={loading ? '…' : accounts} note="People who created an account" />
      </div>
      <p className="-mt-6 mb-8 text-xs text-stone">Orders don&apos;t include cancelled ones. Sales count only orders marked collected, because customers pay when they collect.</p>

      {message && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">{message}</p>}

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, email or phone"
        aria-label="Search customers"
        className="mb-4 w-full max-w-sm rounded-xl border border-stone/20 bg-linen px-3 py-2 text-sm outline-none focus:border-harvest"
      />

      {loading ? (
        <p className="text-sm text-stone">Loading customers…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone/25 bg-linen p-8 text-center text-stone">{customers.length ? 'No customers match that search.' : 'No customers yet.'}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone/15 text-left text-xs font-semibold uppercase tracking-wider text-stone">
                <th className="pb-3 pr-4">Customer</th>
                <th className="pb-3 pr-4">Account</th>
                <th className="pb-3 pr-4">Orders</th>
                <th className="pb-3 pr-4">Collected</th>
                <th className="pb-3 pr-4">Last order</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone/10">
              {shown.map((c) => (
                <tr key={c.user_id || c.email} className="align-top">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-forest">{c.name || '—'}</div>
                    <div className="text-xs text-stone">{c.email}</div>
                    {c.phone && <div className="text-xs text-stone">{c.phone}</div>}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {c.has_account ? (
                      <>
                        <div className="text-forest">Joined {fmtDay(c.joined_at)}</div>
                        {!c.confirmed && <div className="text-amber-700">Email not confirmed yet</div>}
                      </>
                    ) : <span className="text-stone">No account (ordered as a guest)</span>}
                  </td>
                  <td className="py-3 pr-4">{c.order_count}</td>
                  <td className="py-3 pr-4 font-semibold text-forest">{money(c.collected_total)}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{fmtDay(c.last_order_at)}</td>
                  <td className="py-3">
                    {c.has_account && (
                      <button type="button" onClick={() => removeAccount(c)}
                        className="flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                        aria-label={`Delete the account for ${c.email}`}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete account
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
