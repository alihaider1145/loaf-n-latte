/**
 * Live stock sync — replaces any notion of a hardcoded "always available"
 * menu. Polls our Netlify proxy (which itself proxies Toast's stock/86
 * status) and keeps an in-memory map the menu screen reads from on render.
 *
 * If an item sells out mid-shift on the POS, the next poll tick greys it
 * out here automatically — no deploy, no manual toggle on our end.
 */

const POLL_INTERVAL_MS = 30_000;

let availability = {};          // { [toastGuid]: { status, quantity } }
let pollTimer = null;
let onUpdate = null;            // callback fired after each successful poll

export function getAvailability(){ return availability; }

/** True if this menu item should be blocked from being opened/added. */
export function isSoldOut(item){
  const entry = item.toastGuid && availability[item.toastGuid];
  return !!entry && entry.status === 'OUT_OF_STOCK';
}

/** True if it's still orderable but running low — used for a "Limited" badge. */
export function isLimited(item){
  const entry = item.toastGuid && availability[item.toastGuid];
  return !!entry && entry.status === 'QUANTITY_LIMITED';
}

async function poll(restaurantGuid){
  try {
    const resp = await fetch(
      `/.netlify/functions/menu-availability?restaurantGuid=${encodeURIComponent(restaurantGuid)}`,
      { cache: 'no-store' }
    );
    if (!resp.ok) return; // keep last-known state on transient failure
    availability = await resp.json();
    if (onUpdate) onUpdate();
  } catch {
    // Network hiccup — silently keep last-known availability rather than
    // flashing every item back to "available" or throwing an error banner
    // over something this non-critical.
  }
}

/**
 * Starts polling for the given restaurant. Safe to call repeatedly (e.g. on
 * every menu screen render) — it no-ops if already polling that location.
 */
export function startAvailabilitySync(restaurantGuid, onUpdateCb){
  onUpdate = onUpdateCb;
  stopAvailabilitySync();
  poll(restaurantGuid);
  pollTimer = setInterval(() => poll(restaurantGuid), POLL_INTERVAL_MS);
}

export function stopAvailabilitySync(){
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}
