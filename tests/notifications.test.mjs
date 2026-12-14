import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The rule lives in a .jsx file; load just that function (no JSX build step).
const src = readFileSync(new URL('../src/components/admin/NotificationsTab.jsx', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('export function leavesNobodyForOrders'), src.indexOf('const NOBODY'));
const leavesNobody = new Function(`${body.replace('export ', '')}; return leavesNobodyForOrders;`)();

const person = (email, orders) => ({ email, orders, reminder: true });

test('the last person who gets orders cannot be removed or unticked', () => {
  const people = [person('a@example.com', true), person('b@example.com', false)];
  assert.equal(leavesNobody(people, 'a@example.com', false), true);
  assert.equal(leavesNobody(people, 'b@example.com', false), false);
  assert.equal(leavesNobody([person('a@example.com', true), person('b@example.com', true)], 'a@example.com', false), false);
});

test('the first person added must get orders', () => {
  assert.equal(leavesNobody([], 'a@example.com', false), true);
  assert.equal(leavesNobody([], 'a@example.com', true), false);
});
