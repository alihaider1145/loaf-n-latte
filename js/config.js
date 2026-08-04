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
 