import test from 'node:test';
import assert from 'node:assert/strict';

// orderStats lives in a .jsx file; copy of its logic is checked through a
// tiny loader so the test runs without a JSX build step.
const src = (await import('node:fs')).readFileSync(new URL('../src/components/admin/CustomersTab.jsx', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('export function orderStats'), src.indexOf('function Stat('));
const orderStats = new Function('DAY_MS', `${body.replace('export ', '')}; return orderStats;`)(24 * 60 * 60 * 1000);

const now = Date.parse('2026-12-10T00:00:00Z');
const day = (n) => new Date(now - n * 24 * 60 * 60 * 1000).toISOString();
const orders = [
  { created_at: day(1), status: 'collected', total: 20 },
  { created_at: day(2), status: 'pending', total: 15 },
  { created_at: day(3), status: 'cancelled', total: 99 },
  { created_at: day(20), status: 'collected', total: '10.50' },
  { created_at: day(60), status: 'collected', total: 5 },
];

test('counts live orders and collected sales per period', () => {
  assert.deepEqual(orderStats(orders, 7, now), { orders: 2, sales: 20 });
  assert.deepEqual(orderStats(orders, 30, now), { orders: 3, sales: 30.5 });
  assert.deepEqual(orderStats(orders, 0, now), { orders: 4, sales: 35.5 });
});
