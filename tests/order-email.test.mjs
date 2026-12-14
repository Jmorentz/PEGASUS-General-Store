// Offline tests for functions/api/order-email.js. Supabase and Resend are
// faked, so nothing is contacted and no email is sent.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/order-email.js";
import { onRequestPost as contactPost } from "../functions/api/contact.js";

const ORDER_ID = "11111111-2222-4333-8444-555555555555";
const DB_ORDER = {
  id: ORDER_ID,
  short_reference: "12345",
  customer_name: "Test Customer",
  phone: "021 000 0000",
  email: "customer@example.com",
  items: "Sourdough x1",
  collection_date: "2026-12-10",
  collection_time: "10:00",
  total: 9.5,
  status: "ready",
};

let sent;
let claimable;
let users;
let visitor = 0;
let storeList; // what the private Admin list answers

beforeEach(() => {
  sent = [];
  storeList = () => Response.json({ configured: false, emails: [] });
  claimable = { [ORDER_ID]: DB_ORDER };
  users = { "admin-token": { app_metadata: { role: "admin" } },
            "customer-token": { app_metadata: {}, user_metadata: { role: "admin" } } };
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input);
    const token = (init.headers?.Authorization || "").replace("Bearer ", "");
    if (url.hostname === "api.resend.com") {
      sent.push(JSON.parse(init.body));
      return Response.json({ id: `email-${sent.length}` });
    }
    if (url.pathname === "/rest/v1/rpc/claim_order_confirmation") {
      const { p_order_id } = JSON.parse(init.body);
      const row = claimable[p_order_id];
      delete claimable[p_order_id];
      return Response.json(row ? [row] : []);
    }
    if (url.pathname === "/rest/v1/rpc/notification_recipients") {
      const { p_kind, p_key } = JSON.parse(init.body);
      assert.equal(p_kind, "orders");
      return p_key === "list-key" ? storeList() : new Response("no", { status: 401 });
    }
    if (url.pathname === "/auth/v1/user") {
      return users[token] ? Response.json(users[token]) : new Response("no", { status: 401 });
    }
    if (url.pathname === "/rest/v1/orders") {
      return Response.json(token === "admin-token" ? [DB_ORDER] : []);
    }
    throw new Error(`Unexpected request to ${url}`);
  };
});

const ENV = {
  RESEND_API_KEY: "fake",
  SUPABASE_URL: "https://supabase.test",
  SUPABASE_ANON_KEY: "fake-anon",
  CONTACT_TO: "owner@store.test, helper@store.test",
};

async function post(body, token, env = ENV) {
  visitor += 1;
  const headers = { "CF-Connecting-IP": `192.0.2.${visitor}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await onRequestPost({
    env,
    request: new Request("http://localhost/api/order-email", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  });
  return { status: response.status, data: await response.json() };
}

test("order-placed emails customer and store using the database copy", async () => {
  const { status, data } = await post({
    type: "order-placed",
    orderId: ORDER_ID,
    order: { email: "victim@example.com", notes: "spam text" },
  });
  assert.equal(status, 200);
  assert.equal(data.emailedCustomer, true);
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[0].to, ["customer@example.com"]);
  assert.ok(!JSON.stringify(sent).includes("victim@example.com"));
  assert.ok(!JSON.stringify(sent).includes("spam text"));
});

test("customer replies go to the store; store replies go to the customer", async () => {
  await post({ type: "order-placed", orderId: ORDER_ID });
  assert.equal(sent[0].reply_to, "owner@store.test");
  assert.equal(sent[1].reply_to, "customer@example.com");
  sent = [];
  await post({ type: "status-changed", orderId: ORDER_ID }, "admin-token");
  assert.equal(sent[0].reply_to, "owner@store.test");
});

test("store copy goes to CONTACT_TO; missing CONTACT_TO is refused", async () => {
  await post({ type: "order-placed", orderId: ORDER_ID });
  assert.deepEqual(sent[1].to, ["owner@store.test", "helper@store.test"]);
  const response = await onRequestPost({
    env: { ...ENV, CONTACT_TO: "" },
    request: new Request("http://localhost/api/order-email", {
      method: "POST",
      headers: { "CF-Connecting-IP": "203.0.113.77" },
      body: JSON.stringify({ type: "order-placed", orderId: ORDER_ID }),
    }),
  });
  assert.equal(response.status, 500);
});

test("order-placed works only once per order", async () => {
  assert.equal((await post({ type: "order-placed", orderId: ORDER_ID })).status, 200);
  assert.equal((await post({ type: "order-placed", orderId: ORDER_ID })).status, 404);
  assert.equal(sent.length, 2);
});

test("unknown or badly formed order ids send nothing", async () => {
  const unknown = await post({ type: "order-placed", orderId: "99999999-2222-4333-8444-555555555555" });
  assert.equal(unknown.status, 404);
  const bad = await post({ type: "order-placed", orderId: "1 or 1=1" });
  assert.equal(bad.status, 400);
  assert.equal(sent.length, 0);
});

test("status-changed needs an admin sign-in", async () => {
  assert.equal((await post({ type: "status-changed", orderId: ORDER_ID })).status, 403);
  // user_metadata says admin, but only app_metadata counts.
  assert.equal((await post({ type: "status-changed", orderId: ORDER_ID }, "customer-token")).status, 403);
  assert.equal(sent.length, 0);
});

test("status-changed by an admin emails the customer the saved status", async () => {
  const { status, data } = await post(
    { type: "status-changed", orderId: ORDER_ID, order: { status: "cancelled" } },
    "admin-token"
  );
  assert.equal(status, 200);
  assert.equal(data.emailedCustomer, true);
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /ready for collection/);
});

test("accepts the website build's Supabase setting names", async () => {
  const response = await onRequestPost({
    env: {
      RESEND_API_KEY: "fake",
      VITE_SUPABASE_URL: "https://supabase.test",
      VITE_SUPABASE_ANON_KEY: "fake-anon",
      CONTACT_TO: "owner@store.test",
    },
    request: new Request("http://localhost/api/order-email", {
      method: "POST",
      headers: { "CF-Connecting-IP": "203.0.113.9" },
      body: JSON.stringify({ type: "order-placed", orderId: ORDER_ID }),
    }),
  });
  assert.equal(response.status, 200);
  assert.equal(sent.length, 2);
});

test("more than 5 requests a minute from one visitor are refused", async () => {
  const headers = { "CF-Connecting-IP": "198.51.100.7" };
  const statuses = [];
  for (let i = 0; i < 6; i += 1) {
    const response = await onRequestPost({
      env: ENV,
      request: new Request("http://localhost/api/order-email", {
        method: "POST",
        headers,
        body: JSON.stringify({ type: "order-placed", orderId: "bad" }),
      }),
    });
    statuses.push(response.status);
  }
  assert.deepEqual(statuses, [400, 400, 400, 400, 400, 429]);
});

const LIST_ENV = { ...ENV, NOTIFY_LIST_KEY: "list-key" };

test("the Admin list decides who gets orders, but not where replies go", async () => {
  storeList = () => Response.json({ configured: true, emails: ["new@store.test", "owner@store.test"] });
  const { status } = await post({ type: "order-placed", orderId: ORDER_ID }, null, LIST_ENV);
  assert.equal(status, 200);
  assert.deepEqual(sent[1].to, ["new@store.test", "owner@store.test"]);
  assert.equal(sent[0].reply_to, "owner@store.test");
});

test("order emails fall back to CONTACT_TO when the list is empty, broken or locked", async () => {
  const cases = [
    [LIST_ENV, () => Response.json({ configured: false, emails: [] })],
    [LIST_ENV, () => Response.json({ configured: true, emails: [] })],
    [LIST_ENV, () => new Response("down", { status: 500 })],
    [LIST_ENV, () => { throw new Error("network"); }],
    [{ ...ENV, NOTIFY_LIST_KEY: "wrong" }, () => assert.fail("locked")],
  ];
  for (const [env, answer] of cases) {
    sent = [];
    claimable = { [ORDER_ID]: DB_ORDER };
    storeList = answer;
    assert.equal((await post({ type: "order-placed", orderId: ORDER_ID }, null, env)).status, 200);
    assert.deepEqual(sent[1].to, ["owner@store.test", "helper@store.test"]);
  }
});

test("website messages use the Admin list, or CONTACT_TO without it", async () => {
  const message = async (env) => {
    sent = [];
    const response = await contactPost({
      env,
      request: new Request("http://localhost/api/contact", {
        method: "POST",
        body: JSON.stringify({ name: "A", email: "a@example.com", subject: "Hi", message: "Hello" }),
      }),
    });
    assert.equal(response.status, 200);
    return sent[0];
  };
  storeList = () => Response.json({ configured: true, emails: ["new@store.test"] });
  assert.deepEqual((await message(LIST_ENV)).to, ["new@store.test"]);
  assert.equal(sent[0].reply_to, "a@example.com");
  assert.deepEqual((await message(ENV)).to, ["owner@store.test", "helper@store.test"]);
});
