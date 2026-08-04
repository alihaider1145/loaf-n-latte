/**
 * DEMO_BUILD — when true, every Toast touchpoint is mocked end-to-end:
 *   - the payment iframe is a fake styled form instead of Toast's real SDK
 *   - live stock availability comes from a canned response, not Toast's API
 *   - "Place order" resolves with a fabricated order number instead of a
 *     real Toast order
 *
 * This lets the full flow — pick fulfillment, browse a menu with sold-out
 * items greyed out, add to cart, check out, see a confirmation screen with
 * an order number — be recorded/demoed with zero API keys configured.
 *
 * IMPORTANT: this must be flipped to `false` before going live. It's a
 * pure client-side switch; the matching server-side switch is the
 * DEMO_BUILD environment variable on the Netlify functions (see
 * netlify/functions/_lib/demo.js) — set/unset that in the Netlify UI
 * (Site settings → Environment variables) alongside this file.
 */
export const DEMO_BUILD = true;

/**
 * Signed table-token format guard (client-side pre-check only — the real
 * authority is TABLE_TOKENS / a server-side HMAC check in production).
 * Matches opaque codes like "BHAM-12-K9" or "MARB-05-Q2": 3-4 letter site
 * prefix, a numeric table segment, a short alphanumeric signature suffix.
 * This deliberately rejects loose guesses like "12" or "TABLE 12" — those
 * never reach the token lookup at all.
 */
export const TABLE_CODE_PATTERN = /^[A-Z]{3,4}-\d{1,3}-[A-Z0-9]{2,4}$/;

/** Max invalid table-code attempts before the input locks and we fall back
 *  to a "find a team member" screen instead of allowing further guesses. */
export const TABLE_CODE_MAX_ATTEMPTS = 3;
