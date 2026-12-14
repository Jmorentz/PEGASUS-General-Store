// Pegasus site check. See wrangler.toml for what it does and the settings it needs.

import { notificationRecipients, parseAddresses } from '../../../shared/recipients.js';

export const DAILY_CRON = '0 18 * * *';
export const WEEKLY_CRON = '0 19 * * SUN';

// Counts rows in a table without downloading them. Any answer, even zero,
// means the database is awake, and the request itself counts as activity.
export async function countRows(env, table, fetchImpl = fetch) {
  const response = await fetchImpl(`${env.SUPABASE_URL}/rest/v1/${table}?select=id`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      Prefer: 'count=exact',
      Range: '0-0',
    },
  });
  if (!response.ok) {
    throw new Error(`${table}: database answered ${response.status}`);
  }
  const total = Number((response.headers.get('content-range') || '').split('/')[1]);
  return Number.isFinite(total) ? total : 0;
}

export async function checkDatabase(env, fetchImpl = fetch) {
  try {
    const [products, suppliers] = await Promise.all([
      countRows(env, 'products', fetchImpl),
      countRows(env, 'suppliers', fetchImpl),
    ]);
    return { ok: true, products, suppliers };
  } catch (error) {
    return { ok: false, error: String(error?.message || error) };
  }
}

export function weeklyEmail(env, status) {
  const site = env.SITE_URL;
  const lines = status.ok
    ? [
        'Hi,',
        '',
        'This is your weekly reminder to look over the Pegasus General Store website.',
        '',
        `1. Open the website: ${site}`,
        `2. Sign in to Admin (${site}/admin) and check the Orders tab for anything waiting.`,
        "3. Look over the Products list: untick anything you can't supply, and check the prices.",
        '',
        `The website is working. It lists ${status.products} products and ${status.suppliers} suppliers.`,
        '',
        'Pegasus website',
      ]
    : [
        'Hi,',
        '',
        'This is your weekly reminder about the Pegasus General Store website.',
        '',
        "IMPORTANT: the website's database did not answer this morning, so products and",
        'suppliers may not be showing. Please contact Jim straight away.',
        '',
        `Website: ${site}`,
        '',
        'Pegasus website',
      ];
  return {
    subject: status.ok
      ? 'Weekly website check: Pegasus General Store'
      : 'ACTION NEEDED: Pegasus website database is not answering',
    text: lines.join('\n'),
  };
}

export function alertEmail(env, status) {
  return {
    subject: 'Pegasus site check: database not answering',
    text: [
      'The daily Pegasus site check could not reach the Supabase database.',
      '',
      `Error: ${status.error}`,
      '',
      'If the project is paused, restore it in the Supabase dashboard.',
      `Website: ${env.SITE_URL}`,
    ].join('\n'),
  };
}

export async function sendEmail(env, to, { subject, text }, fetchImpl = fetch) {
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.REMINDER_FROM, to, subject, text }),
  });
  if (!response.ok) {
    throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
  }
}

export async function runCheck(cron, env, fetchImpl = fetch) {
  const status = await checkDatabase(env, fetchImpl);
  console.log('database check', JSON.stringify(status));

  if (!status.ok && parseAddresses(env.ALERT_TO).length) {
    await sendEmail(env, parseAddresses(env.ALERT_TO), alertEmail(env, status), fetchImpl);
  }
  if (cron === WEEKLY_CRON) {
    const fallback = parseAddresses(env.REMINDER_TO);
    const to = await notificationRecipients({
      supabaseUrl: env.SUPABASE_URL,
      anonKey: env.SUPABASE_ANON_KEY,
      listKey: env.NOTIFY_LIST_KEY,
      kind: 'reminder',
      fallback,
    }, fetchImpl);
    if (!to.length) {
      if (to === fallback) throw new Error('REMINDER_TO is not set');
      console.log('weekly reminder not sent: nobody is ticked for it in Admin');
      return status;
    }
    await sendEmail(env, to, weeklyEmail(env, status), fetchImpl);
    console.log('weekly reminder sent');
  }
  return status;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCheck(event.cron, env));
  },
};
