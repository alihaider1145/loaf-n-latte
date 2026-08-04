/**
 * Server-side counterpart to js/config.js's DEMO_BUILD.
 *
 * Reads the DEMO_BUILD environment variable (set in the Netlify UI or a
 * local .env for `netlify dev`). Also auto-falls-back to demo mode if
 * TOAST_CLIENT_ID/SECRET simply aren't configured yet, so a fresh clone of
 * this repo "just works" for a demo recording without any setup step.
 */
function isDemoBuild() {
  if (process.env.DEMO_BUILD === 'true') return true;
  if (process.env.DEMO_BUILD === 'false') return false;
  // No explicit flag set — infer demo mode from missing credentials rather
  // than failing outright, so the app never dead-ends without keys.
  return !process.env.TOAST_CLIENT_ID || !process.env.TOAST_CLIENT_SECRET;
}

function fakeOrderNumber() {
  // Looks like a real Toast display number (short, human-readable at a
  // counter/kitchen screen) without implying any real order was placed.
  return String(Math.floor(100 + Math.random() * 900));
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { isDemoBuild, fakeOrderNumber, delay };
