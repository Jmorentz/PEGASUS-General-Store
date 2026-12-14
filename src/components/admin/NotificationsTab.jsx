import { useEffect, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { notificationsApi } from '@/api/client';

const KINDS = [
  ['orders', 'New orders and website messages'],
  ['reminder', 'Monday reminder'],
];

// Would this change leave nobody getting new orders? The database refuses it
// too; checking here lets us explain it before asking.
export function leavesNobodyForOrders(people, email, ordersAfter) {
  return !ordersAfter && !people.some((p) => p.email !== email && p.orders);
}

const NOBODY = 'At least one person must get new orders and website messages. Tick or add someone else first.';

function lastUsed(value) {
  if (!value) return 'not used yet';
  return new Date(value).toLocaleString('en-NZ', {
    timeZone: 'Pacific/Auckland', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

export default function NotificationsTab() {
  const [list, setList] = useState(null); // null until it has loaded
  const [form, setForm] = useState({ email: '', orders: true, reminder: true });
  const [busy, setBusy] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => setList(await notificationsApi.list());

  useEffect(() => {
    load().catch((e) => setErr(e.message)).finally(() => setBusy(false));
  }, []);

  const people = list?.people ?? [];

  // Runs one change, then reloads so the ticks always show what is saved.
  const change = async (action, done) => {
    setBusy(true); setMsg(''); setErr('');
    try {
      await action();
      await load();
      setMsg(done);
      return true;
    } catch (e) {
      setErr(e.message);
      return false;
    } finally { setBusy(false); }
  };

  const refuse = (text) => { setMsg(''); setErr(text); };

  const toggle = (person, kind) => {
    const next = { ...person, [kind]: !person[kind] };
    if (leavesNobodyForOrders(people, person.email, next.orders)) return refuse(NOBODY);
    return change(() => notificationsApi.save(next), `Saved. The change applies from the next email.`);
  };

  const remove = (person) => {
    if (leavesNobodyForOrders(people, person.email, false)) return refuse(NOBODY);
    if (!window.confirm(`Remove ${person.email}? They won't get any store emails from the next one on.`)) return undefined;
    return change(() => notificationsApi.remove(person.email), `${person.email} was removed.`);
  };

  const add = async (event) => {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (people.some((p) => p.email === email)) return refuse('That person is already on the list. Use the ticks next to their address.');
    if (leavesNobodyForOrders(people, email, form.orders)) return refuse(NOBODY);
    const ok = await change(() => notificationsApi.save({ ...form, email }), `${email} was added.`);
    if (ok) setForm({ email: '', orders: true, reminder: true });
    return undefined;
  };

  return (
    <section className="max-w-3xl rounded-3xl border border-stone/15 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-harvest">Who gets our emails</p>
      <h2 className="mt-2 font-heading text-2xl font-bold">Email notifications</h2>
      <p className="mt-2 mb-6 text-sm text-stone">Tick what each person should get. Ticks save straight away and apply from the next email. Only admins can see these addresses.</p>

      {err && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {msg && <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"><Check className="h-4 w-4" /> {msg}</p>}

      {!list ? (
        busy && <p className="text-sm text-stone">Loading…</p>
      ) : (
        <>
          {people.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone/25 bg-linen p-6 text-sm text-stone">Nobody is on this list yet, so emails go to the addresses Jim set up in Cloudflare. Once you add the first person, only the people on this list get emails, so add everyone who needs them.</p>
          ) : (
            <ul className="divide-y divide-stone/10 rounded-2xl border border-stone/15">
              {people.map((p) => (
                <li key={p.email} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-all font-semibold text-forest">{p.email}</span>
                    <button type="button" disabled={busy} onClick={() => remove(p)} aria-label={`Remove ${p.email}`}
                      className="flex shrink-0 items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-6">
                    {KINDS.map(([kind, label]) => (
                      <label key={kind} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={p[kind]} disabled={busy} onChange={() => toggle(p, kind)}
                          aria-label={`${label} for ${p.email}`} className="h-4 w-4 accent-harvest" /> {label}
                      </label>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {people.length > 0 && !people.some((p) => p.reminder) && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">Nobody is ticked for the Monday reminder, so it won&apos;t be sent.</p>
          )}

          <form onSubmit={add} className="mt-6 rounded-2xl border border-stone/15 bg-linen p-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Add a person</span>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com"
                className="w-full rounded-xl border border-stone/20 bg-white px-3 py-2.5 outline-none focus:border-harvest" />
            </label>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-6">
              {KINDS.map(([kind, label]) => (
                <label key={kind} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form[kind]} onChange={(e) => setForm({ ...form, [kind]: e.target.checked })} className="h-4 w-4 accent-harvest" /> {label}
                </label>
              ))}
            </div>
            <button type="submit" disabled={busy} className="mt-4 rounded-full bg-harvest px-5 py-2.5 text-sm font-semibold text-linen hover:bg-harvest-dark disabled:opacity-60">Add person</button>
          </form>

          <p className="mt-4 text-xs text-stone">List last used for an order or message: {lastUsed(list.orders_read_at)}. For the Monday reminder: {lastUsed(list.reminder_read_at)}. (New Zealand time)</p>
        </>
      )}
    </section>
  );
}
