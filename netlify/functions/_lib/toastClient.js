/**
 * Shared Toast OAuth client for all Netlify Functions.
 * Token is cached in-memory for the life of the function container —
 * acceptable here since Toast tokens are long-lived (~1hr) and this is a
 * low-traffic proxy, not a stateful service.
 */

const TOAST_API_BASE = process.env.TOAST_API_BASE || 'https://ws-api.toasttab.com';

let cachedToken = null;
let cachedTokenExpiry = 0;

async function getToastToken() {
  const now = Date.now();
  if (cachedToken && now < cachedTokenExpiry) return cachedToken;

  const resp = await fetch(`${TOAST_API_BASE}/authentication/v1/authentication/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clientId: process.env.TOAST_CLIENT_ID,
      clientSecret: process.env.TOAST_CLIENT_SECRET,
      userAccessType: 'TOAST_MACHINE_CLIENT'
    })
  });

  if (!resp.ok) {
    throw new Error(`Toast auth failed: ${resp.status}`);
  }

  const data = await resp.json();
  cachedToken = data.token.accessToken;
  cachedTokenExpiry = now + (data.token.expiresIn - 60) * 1000;
  return cachedToken;
}

async function toastFetch(path, opts = {}) {
  const token = await getToastToken();
  const resp = await fetch(`${TOAST_API_BASE}${path}`, {
    ...opts,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(opts.headers || {})
    }
  });
  return resp;
}

module.exports = { TOAST_API_BASE, getToastToken, toastFetch };
