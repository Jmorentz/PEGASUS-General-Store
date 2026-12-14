// Cloudflare Pages Function: POST /api/order-email
// Sends Click & Collect order emails via Resend.
//   { type: 'order-placed', orderId }
//     -> confirmation to the customer (if they gave an email) AND a
//        notification to the store (people ticked in Admin > Email
//        notifications, or the CONTACT_TO addresses)
//   { type: 'status-changed', orderId } with an admin's sign-in token
//     -> status update to the customer only (if they gave an email)
// Also needs SUPABASE_URL and SUPABASE_ANON_KEY (already set for the chatbot).
// The Resend API key is NEVER in this file or in the frontend code.
// Set it in Cloudflare Pages > Settings > Environment variables:
//   RESEND_API_KEY = the Resend API key
//   CONTACT_FROM   = orders@pegasusgeneralstore.co.nz (verified domain)
//   CONTACT_TO     = comma-separated store addresses (required, as a Secret:
//                    this repo is public, so addresses stay out of it)
//   CONTACT_REPLY_TO = optional; where customer replies go (default: the
//                    first CONTACT_TO address, whatever the Admin list says).
//   NOTIFY_LIST_KEY = (Secret) lets this function read the Admin list. Without
//                    it, or if the list is empty or can't be read, CONTACT_TO
//                    is used. See shared/recipients.js.
// The store's domain can't receive email, so customer emails carry a
// reply-to address that reaches the store.

import { notificationRecipients, parseAddresses } from "../../shared/recipients.js";

const DEFAULT_FROM = "onboarding@resend.dev";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pickupReference(order) {
  const code = order.short_reference ? `PGS-${order.short_reference}` : "PGS";
  const date = order.collection_date
    ? new Date(`${order.collection_date}T12:00:00`).toLocaleDateString("en-NZ", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : "";
  const parts = [date, order.collection_time].filter(Boolean).join(" · ");
  return parts ? `${code} — pickup ${parts}` : code;
}

function orderSummaryHtml(order) {
  return `<p><strong>Reference:</strong> ${escapeHtml(pickupReference(order))}</p>`
    + `<p><strong>Name:</strong> ${escapeHtml(order.customer_name || "")}</p>`
    + (order.phone ? `<p><strong>Phone:</strong> ${escapeHtml(order.phone)}</p>` : "")
    + (order.items ? `<p><strong>Items:</strong> ${escapeHtml(order.items)}</p>` : "")
    + `<p><strong>Total (pay at counter):</strong> $${Number(order.total || 0).toFixed(2)}</p>`
    + (order.notes ? `<p><strong>Notes:</strong> ${escapeHtml(order.notes)}</p>` : "");
}

function orderSummaryText(order) {
  return [
    `Reference: ${pickupReference(order)}`,
    `Name: ${order.customer_name || ""}`,
    order.phone ? `Phone: ${order.phone}` : "",
    order.items ? `Items: ${order.items}` : "",
    `Total (pay at counter): $${Number(order.total || 0).toFixed(2)}`,
    order.notes ? `Notes: ${order.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const STATUS_MESSAGES = {
  confirmed: {
    subject: (ref) => `Your Pegasus order is confirmed — ${ref}`,
    heading: "Your order is confirmed.",
    body: "We've confirmed your Click & Collect order. We'll let you know when it's ready for collection.",
  },
  ready: {
    subject: (ref) => `Your Pegasus order is ready for collection — ${ref}`,
    heading: "Your order is ready for collection.",
    body: "Your Click & Collect order is ready. Please bring your reference below when you come to 60 Pegasus Main Street, and pay at the counter.",
  },
  collected: {
    subject: (ref) => `Thanks for collecting your Pegasus order — ${ref}`,
    heading: "Thanks for collecting your order.",
    body: "Thanks for shopping at Pegasus General Store — we hope to see you again soon.",
  },
  cancelled: {
    subject: (ref) => `Your Pegasus order has been cancelled — ${ref}`,
    heading: "Your order has been cancelled.",
    body: "Your Click & Collect order has been cancelled. If this wasn't expected, please call us on +64 3 312 6699.",
  },
  pending: {
    subject: (ref) => `Your Pegasus order is received — ${ref}`,
    heading: "We've received your order.",
    body: "We've received your Click & Collect order and will confirm it shortly.",
  },
};

async function sendEmail(apiKey, from, { to, subject, html, text, replyTo }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `Pegasus General Store <${from}>`,
      to,
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      html,
      text,
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Resend ${response.status}: ${detail}`);
  }
  const data = await response.json();
  return data.id || null;
}

// The service never trusts order details sent by the browser. It reads the
// order from Supabase, so nobody can use it to email made-up text to any
// address:
//   order-placed:   anyone with the new order's id, once, within 15 minutes
//                   (database function claim_order_confirmation)
//   status-changed: only a signed-in admin (app_metadata role 'admin')
const ORDER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_TRACKED_IPS = 10000;
const requestCounts = new Map();

function isRateLimited(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  let entry = requestCounts.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (requestCounts.size >= MAX_TRACKED_IPS) requestCounts.clear();
    entry = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
    requestCounts.set(ip, entry);
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function supabaseHeaders(env, token) {
  return {
    apikey: env.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token || env.SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };
}

async function claimNewOrder(env, orderId) {
  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/rpc/claim_order_confirmation`,
    {
      method: "POST",
      headers: supabaseHeaders(env),
      body: JSON.stringify({ p_order_id: orderId }),
    },
  );
  if (!response.ok) throw new Error(`Supabase ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) ? rows[0] ?? null : null;
}

async function isAdminToken(env, token) {
  if (!token) return false;
  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: supabaseHeaders(env, token),
  });
  if (!response.ok) return false;
  const user = await response.json();
  return user?.app_metadata?.role === "admin";
}

async function readOrderAsAdmin(env, token, orderId) {
  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/orders?id=eq.${orderId}&select=*`,
    { headers: supabaseHeaders(env, token) },
  );
  if (!response.ok) throw new Error(`Supabase ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) ? rows[0] ?? null : null;
}

// The Cloudflare project stores the Supabase address and public (anon) key
// under the website build's names, VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY, so accept those as well.
function settingsFrom(env) {
  return {
    RESEND_API_KEY: env.RESEND_API_KEY,
    CONTACT_FROM: env.CONTACT_FROM,
    CONTACT_TO: parseAddresses(env.CONTACT_TO),
    NOTIFY_LIST_KEY: env.NOTIFY_LIST_KEY,
    CONTACT_REPLY_TO: env.CONTACT_REPLY_TO,
    SUPABASE_URL: env.SUPABASE_URL || env.VITE_SUPABASE_URL,
    SUPABASE_ANON_KEY: env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY,
  };
}

export async function onRequestPost(context) {
  const env = settingsFrom(context.env);
  const { request } = context;

  if (!env.RESEND_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.CONTACT_TO.length) {
    return Response.json(
      { error: "Email is not configured yet." },
      { status: 500 },
    );
  }

  if (isRateLimited(request)) {
    return Response.json(
      { error: "Too many requests. Please try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const type = body?.type;
  const orderId = String(body?.orderId || "");
  if (type !== "order-placed" && type !== "status-changed") {
    return Response.json({ error: "Unknown email type." }, { status: 400 });
  }
  if (!ORDER_ID_PATTERN.test(orderId)) {
    return Response.json({ error: "Order details are missing." }, { status: 400 });
  }

  let order;
  try {
    if (type === "order-placed") {
      order = await claimNewOrder(env, orderId);
    } else {
      const token = (request.headers.get("Authorization") || "")
        .replace(/^Bearer\s+/i, "")
        .trim();
      if (!(await isAdminToken(env, token))) {
        return Response.json({ error: "Admin sign-in required." }, { status: 403 });
      }
      order = await readOrderAsAdmin(env, token, orderId);
    }
  } catch {
    return Response.json({ error: "Could not read the order." }, { status: 502 });
  }
  if (!order) {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }

  const from = (env.CONTACT_FROM || DEFAULT_FROM).trim();
  const ref = pickupReference(order);
  const customerEmail = String(order.email || "").trim();
  const storeReplyTo = String(env.CONTACT_REPLY_TO || env.CONTACT_TO[0]).trim();
  const ids = [];

  try {
    if (type === "order-placed") {
      // 1) Confirmation to the customer, if they gave an email.
      if (customerEmail.includes("@")) {
        ids.push(
          await sendEmail(env.RESEND_API_KEY, from, {
            to: [customerEmail],
            replyTo: storeReplyTo,
            subject: `Your Pegasus Click & Collect order — ${ref}`,
            html: `<p>Kia ora ${escapeHtml(order.customer_name)},</p><p>Thanks for your Click &amp; Collect order. Please bring your reference when you collect, and pay at the counter.</p>${orderSummaryHtml(order)}<p>Pegasus General Store, 60 Pegasus Main Street, Pegasus — +64 3 312 6699</p>`,
            text: `Kia ora ${order.customer_name},\n\nThanks for your Click & Collect order. Please bring your reference when you collect, and pay at the counter.\n\n${orderSummaryText(order)}\n\nPegasus General Store, 60 Pegasus Main Street, Pegasus — +64 3 312 6699`,
          }),
        );
      }
      // 2) Notification to the store, always.
      const storeTo = await notificationRecipients({
        supabaseUrl: env.SUPABASE_URL,
        anonKey: env.SUPABASE_ANON_KEY,
        listKey: env.NOTIFY_LIST_KEY,
        kind: "orders",
        fallback: env.CONTACT_TO,
      });
      ids.push(
        await sendEmail(env.RESEND_API_KEY, from, {
          to: storeTo,
          ...(customerEmail.includes("@") ? { replyTo: customerEmail } : {}),
          subject: `New Click & Collect order ${ref} — ${order.customer_name}, $${Number(order.total || 0).toFixed(2)}`,
          html: `<p>A new Click &amp; Collect order was placed on the website.</p>${orderSummaryHtml(order)}${customerEmail ? `<p><strong>Customer email:</strong> ${escapeHtml(customerEmail)}</p>` : "<p><strong>Customer email:</strong> not given</p>"}`,
          text: `A new Click & Collect order was placed on the website.\n\n${orderSummaryText(order)}\nCustomer email: ${customerEmail || "not given"}`,
        }),
      );
      return Response.json({ ok: true, ids, emailedCustomer: customerEmail.includes("@") });
    }

    // status-changed: customer only, and only if they gave an email.
    if (!customerEmail.includes("@")) {
      return Response.json({ ok: true, emailedCustomer: false, reason: "No customer email on this order." });
    }
    const message = STATUS_MESSAGES[order.status] || STATUS_MESSAGES.pending;
    ids.push(
      await sendEmail(env.RESEND_API_KEY, from, {
        to: [customerEmail],
        replyTo: storeReplyTo,
        subject: message.subject(ref),
        html: `<p>Kia ora ${escapeHtml(order.customer_name)},</p><p>${escapeHtml(message.heading)} ${escapeHtml(message.body)}</p>${orderSummaryHtml(order)}<p>Pegasus General Store, 60 Pegasus Main Street, Pegasus — +64 3 312 6699</p>`,
        text: `Kia ora ${order.customer_name},\n\n${message.heading} ${message.body}\n\n${orderSummaryText(order)}\n\nPegasus General Store, 60 Pegasus Main Street, Pegasus — +64 3 312 6699`,
      }),
    );
    return Response.json({ ok: true, ids, emailedCustomer: true });
  } catch (error) {
    return Response.json(
      { error: "Could not send the order email.", detail: error.message },
      { status: 502 },
    );
  }
}
