/**
 * GET /.netlify/functions/menu-availability?restaurantGuid=...
 *
 * Read-only proxy for Toast's real-time item availability. Returns a flat
 * map of { [toastItemGuid]: { status, quantity } } so the frontend can grey
 * out sold-out items without us ever hardcoding or persisting stock state
 * ourselves — Toast (and whatever the kitchen 86's on the POS) remains the
 * single source of truth.
 *
 * Response is cached in-memory for ~15s per restaurant to keep this cheap
 * to poll from the client without hammering Toast on every tab.
 */

const { toastFetch } = require('./_lib/toastClient');
const { isDemoBuild, delay } = require('./_lib/demo');

const CACHE_TTL_MS = 15_000;
const cache = new Map(); // restaurantGuid -> { expiry, data }

// Canned response for DEMO_BUILD — deliberately marks a couple of items
// out-of-stock / limited so a recorded demo actually shows the grey-out
// behavior instead of a menu where everything's just always available.
// These GUIDs match the placeholder toastGuid values in js/data.js
// (toast-item-m1, toast-item-s2, etc).
const DEMO_AVAILABILITY = {
  'toast-item-m1': { status: 'OUT_OF_STOCK', quantity: 0 },   // Iced Blueberry Matcha
  'toast-item-s2': { status: 'QUANTITY_LIMITED', quantity: 3 } // Lamb Chimichurri
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const restaurantGuid = event.queryStringParameters && event.queryStringParameters.restaurantGuid;
  if (!restaurantGuid) {
    return { statusCode: 400, body: JSON.stringify({ error: 'restaurantGuid is required' }) };
  }

  if (isDemoBuild()) {
    await delay(300); // small delay so the poll doesn't feel suspiciously instant on camera
    return {
      statusCode: 200,
      headers: { 'Cache-Control': 'no-store' },
      body: JSON.stringify(DEMO_AVAILABILITY)
    };
  }

  const cached = cache.get(restaurantGuid);
  if (cached && Date.now() < cached.expiry) {
    return {
      statusCode: 200,
      headers: { 'Cache-Control': 'no-store' },
      body: JSON.stringify(cached.data)
    };
  }

  try {
    // Toast's Stock API reports per-item availability (IN_STOCK / OUT_OF_STOCK /
    // QUANTITY_LIMITED) for anything the restaurant has inventory tracking or
    // manual 86-ing enabled on. Items not present in the response are treated
    // as normally available.
    const resp = await toastFetch(
      `/stock/v2/inventory?restaurantGuid=${encodeURIComponent(restaurantGuid)}`
    );

    if (!resp.ok) {
      const detail = await resp.text();
      return {
        statusCode: resp.status,
        body: JSON.stringify({ error: 'Toast stock lookup failed', detail })
      };
    }

    const raw = await resp.json();

    const availability = {};
    for (const entry of raw) {
      availability[entry.guid] = {
        status: entry.status,        // 'IN_STOCK' | 'OUT_OF_STOCK' | 'QUANTITY_LIMITED'
        quantity: entry.quantity ?? null
      };
    }

    cache.set(restaurantGuid, { expiry: Date.now() + CACHE_TTL_MS, data: availability });

    return {
      statusCode: 200,
      headers: { 'Cache-Control': 'no-store' },
      body: JSON.stringify(availability)
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: 'Toast integration failure', message: err.message })
    };
  }
};
