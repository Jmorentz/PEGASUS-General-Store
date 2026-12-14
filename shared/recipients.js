// Who gets the store's emails. Used by the website's email functions
// (functions/api) and the Monday reminder job (workers/site-check).
//
// The list is edited in Admin > Email notifications and kept privately in the
// database (supabase-notifications.sql). Reading it needs the secret
// NOTIFY_LIST_KEY. If the list is empty or can't be read for any reason, the
// addresses saved in Cloudflare are used, so no email is missed.
// Never log the addresses or the key.

export function parseAddresses(value) {
  return String(value || "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
}

// kind: "orders" or "reminder". fallback: array of addresses.
export async function notificationRecipients(
  { supabaseUrl, anonKey, listKey, kind, fallback },
  fetchImpl = fetch,
) {
  if (!supabaseUrl || !anonKey || !listKey) return fallback;
  try {
    const response = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/notification_recipients`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_kind: kind, p_key: listKey.trim() }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`database answered ${response.status}`);
    const data = await response.json();
    if (!data?.configured) return fallback;
    if (!Array.isArray(data.emails)) throw new Error("unexpected answer");
    const emails = data.emails.filter((e) => typeof e === "string" && e.includes("@"));
    // Somebody must always get orders. The reminder may be switched off for everyone.
    if (kind === "orders" && emails.length === 0) return fallback;
    return emails;
  } catch (error) {
    console.error(`Email list (${kind}) not read, using the Cloudflare addresses:`, error?.message);
    return fallback;
  }
}
