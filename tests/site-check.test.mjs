import test from 'node:test';
import assert from 'node:assert/strict';
import { runCheck, DAILY_CRON, WEEKLY_CRON } from '../workers/site-check/src/index.js';

const env = {
  SUPABASE_URL: 'https://db.example',
  SUPABASE_ANON_KEY: 'anon',
  RESEND_API_KEY: 'resend',
  SITE_URL: 'https://site.example',
  REMINDER_FROM: 'Site <orders@site.example>',
  REMINDER_TO: 'owner@example.com',
  ALERT_TO: 'helper@example.com, other@example.com',
};

function fakeFetch({ dbOk = true, list } = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.startsWith('https://db.example')) {
      if (!dbOk) return new Response('paused', { status: 540 });
      if (url.includes('/rpc/')) {
        assert.deepEqual(JSON.parse(init.body), { p_kind: 'reminder', p_key: 'list-key' });
        return Response.json(list);
      }
      const total = url.includes('/products') ? 12 : 4;
      return new Response('[]', { status: 206, headers: { 'content-range': `0-0/${total}` } });
    }
    return new Response('{"id":"x"}', { status: 200 });
  };
  return { impl, calls, emails: () => calls.filter((c) => c.url.includes('resend')).map((c) => JSON.parse(c.init.body)) };
}

test('daily run touches the database and sends no email', async () => {
  const f = fakeFetch();
  const status = await runCheck(DAILY_CRON, env, f.impl);
  assert.deepEqual(status, { ok: true, products: 12, suppliers: 4 });
  assert.equal(f.emails().length, 0);
  assert.equal(f.calls[0].init.headers.apikey, 'anon');
});

test('weekly run emails the reminder with counts', async () => {
  const f = fakeFetch();
  await runCheck(WEEKLY_CRON, env, f.impl);
  const [mail] = f.emails();
  assert.deepEqual(mail.to, ['owner@example.com']);
  assert.equal(mail.from, 'Site <orders@site.example>');
  assert.match(mail.text, /12 products and 4 suppliers/);
  assert.match(mail.text, /https:\/\/site\.example\/admin/);
});

test('database down: alert on a daily run, warning in the weekly email', async () => {
  const daily = fakeFetch({ dbOk: false });
  await runCheck(DAILY_CRON, env, daily.impl);
  assert.deepEqual(daily.emails().map((m) => m.to), [['helper@example.com', 'other@example.com']]);

  const weekly = fakeFetch({ dbOk: false });
  await runCheck(WEEKLY_CRON, env, weekly.impl);
  const mails = weekly.emails();
  assert.equal(mails.length, 2);
  assert.match(mails[1].subject, /ACTION NEEDED/);
  assert.match(mails[1].text, /contact Jim/);
});

test('no alert address: a failed daily run sends nothing', async () => {
  const f = fakeFetch({ dbOk: false });
  await runCheck(DAILY_CRON, { ...env, ALERT_TO: '' }, f.impl);
  assert.equal(f.emails().length, 0);
});

const listEnv = { ...env, NOTIFY_LIST_KEY: 'list-key' };

test('weekly reminder goes to the people ticked in Admin', async () => {
  const f = fakeFetch({ list: { configured: true, emails: ['a@example.com', 'b@example.com'] } });
  await runCheck(WEEKLY_CRON, listEnv, f.impl);
  assert.deepEqual(f.emails()[0].to, ['a@example.com', 'b@example.com']);
});

test('weekly reminder falls back to REMINDER_TO when the list is empty or the database is down', async () => {
  const empty = fakeFetch({ list: { configured: false, emails: [] } });
  await runCheck(WEEKLY_CRON, listEnv, empty.impl);
  assert.deepEqual(empty.emails()[0].to, ['owner@example.com']);
  const down = fakeFetch({ dbOk: false });
  await runCheck(WEEKLY_CRON, listEnv, down.impl);
  assert.deepEqual(down.emails()[1].to, ['owner@example.com']);
});

test('nobody ticked for the reminder: none is sent', async () => {
  const f = fakeFetch({ list: { configured: true, emails: [] } });
  await runCheck(WEEKLY_CRON, listEnv, f.impl);
  assert.equal(f.emails().length, 0);
});
