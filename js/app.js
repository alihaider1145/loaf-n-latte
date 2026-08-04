import { state, resetForNewOrder, resetForFulfillmentChange, nextUid } from './state.js';
import { LOCATIONS, TABLE_TOKENS, MENU, CATS, SIZE_DELTA, MILK_DELTA, hasOptions } from './data.js';
import { TABLE_CODE_PATTERN, TABLE_CODE_MAX_ATTEMPTS, DEMO_BUILD } from './config.js';
import { screenLanding } from './screens/landing.js';
import { screenLocations } from './screens/locations.js';
import { screenAddress } from './screens/address.js';
import { screenTable } from './screens/table.js';
import { screenMenu } from './screens/menu.js';
import { screenCart, grandTotal } from './screens/cart.js';
import { screenCheckout } from './screens/checkout.js';
import { screenConfirmation } from './screens/confirmation.js';
import { startAvailabilitySync, stopAvailabilitySync, isSoldOut } from './services/menuAvailability.js';
import { mountToastPayment, unmountToastPayment, tokenizeCard } from './services/toastPayments.js';

/* ===================== HELPERS ===================== */
export function fmt(n){ return '£' + n.toFixed(2); }
export function esc(s){ const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
export const nowHour = new Date().getHours();
export function isOpen(loc){ return nowHour >= loc.open && nowHour < loc.close; }

/** Rounds to the nearest penny. Applied to every priced line — most
 *  importantly customized drink combinations (size + milk deltas) — before
 *  it's ever written into the cart, so totals never drift from floating
 *  point sub-penny error accumulating across multiple lines. */
export function roundToPenny(n){ return Math.round(n * 100) / 100; }

export function cartTotal(){ return roundToPenny(state.cart.reduce((sum, l) => sum + l.price * l.qty, 0)); }
export function cartCount(){ return state.cart.reduce((sum, l) => sum + l.qty, 0); }
export function serviceCharge(){ return roundToPenny(cartTotal() * 0.10); }

export function go(screen){ state.screen = screen; render(); window.scrollTo(0, 0); }

/** Human-readable fulfillment + branch/table label for the persistent
 *  context bar shown across menu, cart, and checkout. */
export function fulfillmentLabel(){
  if (state.fulfillment === 'pickup') return `Pickup · ${LOCATIONS[state.location]?.short || ''}`;
  if (state.fulfillment === 'delivery') return `Delivery · ${LOCATIONS[state.location]?.short || ''}`;
  if (state.fulfillment === 'dinein') return `Dine-in · Table ${state.table?.table || ''}`;
  return '';
}

/** Persistent context bar: shown on menu, cart, and checkout so the guest
 *  always knows their fulfillment/branch and is always one tap from being
 *  able to change it — without wiping their cart (resetForFulfillmentChange
 *  only clears fulfillment/location/table, not `cart`). */
export function ctxBarHtml(){
  return `
    <div class="ctx-bar">
      <span class="ctx-bar-label">${fulfillmentLabel()}</span>
      <button class="ctx-bar-change" data-action="changeFulfillment">Change</button>
    </div>`;
}

function findItem(id){
  for (const c of CATS) {
    const found = MENU[c].items.find(i => i.id === id);
    if (found) return found;
  }
  return null;
}

/** Resolves which café branch services a typed delivery address. Demo
 *  stand-in for a real geocode/distance lookup — matches on UK postcode
 *  outward-code prefix against each branch's configured service area,
 *  falling back to Marble Arch if nothing matches. */
function resolveDeliveryBranch(addressText){
  const outward = (addressText.match(/\b([A-Z]{1,2}\d{1,2}[A-Z]?)\b/i) || [])[1]?.toUpperCase() || '';
  const prefix = outward.match(/^[A-Z]+/)?.[0] || '';
  for (const loc of Object.values(LOCATIONS)) {
    if (loc.deliveryPostcodePrefixes.includes(prefix)) return loc.id;
  }
  return 'marble';
}

/* ===================== RENDER ROOT ===================== */
export function render(){
  const app = document.getElementById('app');
  let html = '';
  switch (state.screen) {
    case 'landing': html = screenLanding(); break;
    case 'locations': html = screenLocations(); break;
    case 'address': html = screenAddress(); break;
    case 'table': html = screenTable(); break;
    case 'menu': html = screenMenu(); break;
    case 'cart': html = screenCart(); break;
    case 'checkout': html = screenCheckout(); break;
    case 'confirmation': html = screenConfirmation(); break;
    default: html = screenLanding();
  }
  app.innerHTML = html;

  // Live stock sync only matters while the menu (or its item sheet) is
  // visible — start/stop the poll loop alongside that, rather than running
  // it globally for the whole session.
  if (state.screen === 'menu' && state.location) {
    const loc = LOCATIONS[state.location];
    startAvailabilitySync(loc.toastRestaurantGuid, () => {
      // A poll tick landed — re-render so any item that just sold out
      // greys out immediately, even mid-browse.
      if (state.screen === 'menu') render();
    });
  } else {
    stopAvailabilitySync();
  }

  // Mount Toast's hosted card iframe only when it's actually needed —
  // unmount otherwise so we're never holding a stale instance.
  if (state.screen === 'checkout' && state.payment === 'card') {
    mountToastPayment('toastPaymentFrame');
  } else {
    unmountToastPayment();
  }

  // Re-focus stateful inputs that live outside the delegated click handler.
  const addrInput = document.getElementById('addrInput');
  if (addrInput) addrInput.oninput = (e) => { state.addressText = e.target.value; };

  const tableCodeInput = document.getElementById('tableCodeInput');
  if (tableCodeInput) tableCodeInput.oninput = (e) => {
    // Uppercase-as-you-type since valid codes are always upper-case —
    // keeps what's on screen matching the format hint without the guest
    // having to hit caps lock. Written back to the field itself (not just
    // state) so the visible text actually flips case as they type, with
    // the cursor position preserved since toUpperCase() never changes
    // string length.
    const pos = e.target.selectionStart;
    state.tableManualInput = e.target.value.toUpperCase();
    e.target.value = state.tableManualInput;
    e.target.setSelectionRange(pos, pos);
  };

  const sheetNotes = document.getElementById('sheetNotes');
  if (sheetNotes) sheetNotes.oninput = (e) => { state.sheetNotes = e.target.value; };

  // Deliberately NOT re-rendering (render() replaces #app's whole innerHTML,
  // which would drop focus/cursor position on every keystroke). The "Place
  // order" button's disabled state depends on name+phone, though, so it
  // needs a direct DOM patch here or it would otherwise stay disabled
  // forever after the initial render — even once both fields are filled in.
  const guestName = document.getElementById('guestName');
  if (guestName) guestName.oninput = (e) => { state.name = e.target.value; syncPlaceOrderButton(); };

  const guestPhone = document.getElementById('guestPhone');
  if (guestPhone) guestPhone.oninput = (e) => { state.phone = e.target.value; syncPlaceOrderButton(); };
}

function syncPlaceOrderButton(){
  const btn = document.querySelector('[data-action="placeOrder"]');
  if (!btn) return;
  const canSubmit = state.name.trim() && state.phone.trim() && !state.submitting;
  btn.disabled = !canSubmit;
}

/* ===================== ACTION DISPATCH =====================
   Every interactive element carries data-action (+ optional data-value)
   instead of inline handlers, delegated from a single document listener. */
function handle(ds){
  const action = ds.action, value = ds.value;
  switch (action) {
    /* ---------- landing: single decision point for fulfillment type ----------
       This is the ONLY place fulfillment is chosen. Nothing downstream
       re-asks pickup-vs-delivery — the branch listing, address screen, and
       table scan all inherit `state.fulfillment` from here. */
    case 'pickFulfillment':
      state.fulfillment = value;
      if (value === 'pickup') go('locations');       // pickup still needs a branch pick
      else if (value === 'delivery') go('address');   // delivery: type address, backend resolves branch
      else if (value === 'dinein') go('table');       // dine-in: straight to the scan sequence
      break;

    case 'go': go(value); break;

    // Lets a guest change branch/fulfillment mid-session from the context
    // bar without losing whatever's already in their cart.
    case 'changeFulfillment':
      resetForFulfillmentChange();
      render();
      window.scrollTo(0, 0);
      break;

    case 'newOrder':
      resetForNewOrder();
      go('landing');
      break;

    case 'none':
      // Inert target (e.g. a sold-out card) — explicitly a no-op.
      break;

    /* ---------- pickup ---------- */
    case 'pickLocation':
      state.location = value;
      go('menu');
      break;

    /* ---------- delivery ---------- */
    case 'findCafe': {
      if (!state.addressText.trim()) break;
      // Backend/heuristic nearest-café resolution — the guest never picks
      // a branch for delivery, it's inferred from their address.
      state.location = resolveDeliveryBranch(state.addressText);
      state.addressResolved = true;
      render();
      break;
    }

    /* ---------- dine-in ---------- */
    case 'startScan':
      state.scanning = true;
      render();
      setTimeout(() => {
        state.scanning = false;
        state.table = { location: 'bham', table: 12 };
        state.tableCode = 'BHAM-12-K9';
        state.location = state.table.location;
        state.tableLocked = true;
        render();
      }, 1400);
      break;

    case 'submitTableCode': {
      if (state.tableBlocked) break;
      const input = document.getElementById('tableCodeInput');
      const code = (input ? input.value : state.tableManualInput).trim().toUpperCase();

      // Hack-proofing: reject anything that isn't shaped like an opaque
      // signed token BEFORE it ever reaches the lookup. A guest typing
      // "12" or "TABLE 12" never gets a lookup attempt at all — it's
      // treated the same as a wrong code for lockout-counting purposes.
      const wellFormed = TABLE_CODE_PATTERN.test(code);
      const match = wellFormed ? TABLE_TOKENS[code] : null;

      if (match) {
        state.table = match;
        state.tableCode = code;
        state.location = match.location;
        state.tableLocked = true;
        state.tableAttempts = 0;
      } else {
        state.tableAttempts += 1;
        if (state.tableAttempts >= TABLE_CODE_MAX_ATTEMPTS) {
          state.tableBlocked = true;
        }
      }
      render();
      break;
    }

    /* ---------- menu ---------- */
    case 'setCat':
      state.activeCat = value;
      render();
      break;

    case 'openItem': {
      const item = findItem(value);
      // Guard: only items with real modifiers ever open the sheet — this
      // mirrors the templates only wiring 'openItem' onto such items, but
      // stays safe even if that ever drifts.
      if (!item || isSoldOut(item) || !hasOptions(item)) break;
      state.sheetItemId = value;
      state.sheetSize = 'M'; state.sheetMilk = 'Oat'; state.sheetSweet = 'Regular';
      state.sheetAddons = []; state.sheetNotes = ''; state.sheetQty = 1;
      render();
      break;
    }

    case 'closeSheet':
      state.sheetItemId = null;
      render();
      break;

    case 'sheetSet': {
      const [field, val] = value.split(':');
      if (field === 'size') state.sheetSize = val;
      if (field === 'milk') state.sheetMilk = val;
      if (field === 'sweet') state.sheetSweet = val;
      render();
      break;
    }

    case 'sheetToggleAddon': {
      const i = state.sheetAddons.indexOf(value);
      if (i === -1) state.sheetAddons.push(value); else state.sheetAddons.splice(i, 1);
      render();
      break;
    }

    case 'sheetQty': {
      const delta = parseInt(value, 10);
      state.sheetQty = Math.max(1, state.sheetQty + delta);
      render();
      break;
    }

    case 'addToCart': {
      const item = findItem(state.sheetItemId);
      if (!item || isSoldOut(item)) {
        // Stock flipped while the sheet was open — refuse and let the
        // sheet's own re-render show the sold-out banner.
        render();
        break;
      }
      const opts = item.drink
        ? `${state.sheetSize} · ${state.sheetMilk} · ${state.sheetSweet}`
        : (state.sheetAddons.length ? state.sheetAddons.join(', ') : null);

      // Resolve the final per-unit price including modifier deltas, rounded
      // to the nearest penny so combinations like Large + Almond never
      // carry sub-penny floating point drift into the cart total.
      let unitPrice = item.price;
      if (item.drink) {
        unitPrice = roundToPenny(item.price + (SIZE_DELTA[state.sheetSize] || 0) + (MILK_DELTA[state.sheetMilk] || 0));
      } else if (item.addons && item.addons.length) {
        const addonTotal = state.sheetAddons.reduce((sum, name) => {
          const found = item.addons.find(a => a.name === name);
          return sum + (found ? found.price : 0);
        }, 0);
        unitPrice = roundToPenny(item.price + addonTotal);
      }

      state.cart.push({
        uid: nextUid(), itemId: item.id, name: item.name, price: unitPrice,
        qty: state.sheetQty, opts, optsText: opts, notes: state.sheetNotes
      });
      state.sheetItemId = null;
      render();
      break;
    }

    // One-tap add for items with no modifiers — the default path for the
    // large majority of the catalog now (all food except where a genuine
    // `addons` list is defined).
    case 'quickAdd': {
      const item = findItem(value);
      if (!item || isSoldOut(item)) break;
      state.cart.push({
        uid: nextUid(), itemId: item.id, name: item.name, price: item.price,
        qty: 1, opts: null, optsText: null, notes: ''
      });
      render();
      break;
    }

    case 'quickQty': {
      const [itemId, deltaStr] = value.split(':');
      const delta = parseInt(deltaStr, 10);
      const item = findItem(itemId);
      if (delta > 0 && item && isSoldOut(item)) break; // can't increase a sold-out item
      const line = state.cart.find(l => l.itemId === itemId && !l.opts);
      if (!line) break;
      line.qty += delta;
      if (line.qty <= 0) {
        state.cart = state.cart.filter(l => l !== line);
      }
      render();
      break;
    }

    /* ---------- cart ---------- */
    case 'cartQty': {
      const [uid, deltaStr] = value.split(':');
      const delta = parseInt(deltaStr, 10);
      const line = state.cart.find(l => l.uid === uid);
      if (!line) break;
      if (delta > 0) {
        const item = findItem(line.itemId);
        if (item && isSoldOut(item)) break; // can't increase a line that's since sold out
      }
      line.qty += delta;
      if (line.qty <= 0) state.cart = state.cart.filter(l => l !== line);
      render();
      break;
    }

    case 'cartRemove':
      state.cart = state.cart.filter(l => l.uid !== value);
      render();
      break;

    /* ---------- checkout ---------- */
    case 'setTime': {
      const [field, val] = value.split(':');
      state[field] = val;
      render();
      break;
    }

    case 'setTip': {
      const [field, val] = value.split(':');
      state[field] = parseInt(val, 10);
      render();
      break;
    }

    case 'toggleRoundUp':
      state.roundUp = !state.roundUp;
      render();
      break;

    case 'setPayment':
      state.payment = value;
      render();
      break;

    case 'placeOrder':
      placeOrder();
      break;

    default:
      break;
  }
}

/** Rounds the current pre-tip total up to the nearest whole pound and
 *  returns that delta — the "round up for the team" amount shown on the
 *  pickup checkout chip. Already rounded to the penny since it's derived
 *  from roundToPenny'd totals. */
export function roundUpAmount(){
  const total = cartTotal() + serviceCharge();
  return roundToPenny(Math.ceil(total) - total);
}

/**
 * Single collapse-point to Toast for every fulfillment type. Tokenizes card
 * details via Toast's iframe (if that's the chosen method), builds one
 * payload, fires exactly one fetch() to our Netlify function, and relays
 * Toast's own order confirmation back into state. We never fabricate an
 * order number or track status ourselves beyond this.
 *
 * Dine-in orders always tokenize and charge up front here too — there is no
 * "add to open tab" path anywhere in this flow, by design (fraud/chargeback
 * surface reduction: a guest can't walk on an unpaid dine-in order).
 */
async function placeOrder(){
  if (state.submitting) return;
  if (!state.name.trim() || !state.phone.trim()) return;

  state.submitting = true;
  state.submitError = null;
  render();

  try {
    let paymentToken = null;
    if (state.payment === 'card') {
      paymentToken = await tokenizeCard(); // opaque token only — no raw card data touches our code
    } else {
      // Apple Pay / Google Pay tokenization is handled by their own device
      // sheet via the same Toast SDK; wired identically once enabled —
      // placeholder here keeps the single-fetch contract intact for now.
      paymentToken = `wallet:${state.payment}`;
    }

    let tipAmount = 0;
    if (state.fulfillment === 'delivery') {
      tipAmount = roundToPenny(cartTotal() * (state.courierTipPct / 100));
    } else if (state.fulfillment === 'pickup' && state.roundUp) {
      tipAmount = roundUpAmount();
    }

    const loc = LOCATIONS[state.location];

    const payload = {
      restaurantGuid: loc.toastRestaurantGuid,
      fulfillment: state.fulfillment,
      cart: state.cart.map(l => ({
        itemId: l.itemId, qty: l.qty, optsText: l.opts, notes: l.notes
      })),
      guest: { name: state.name.trim(), phone: state.phone.trim() },
      fulfillmentDetails: {
        address: state.fulfillment === 'delivery' ? state.addressText : undefined,
        tableToken: state.fulfillment === 'dinein' ? state.tableCode : undefined,
        time: state.fulfillment === 'delivery' ? state.deliveryTime
          : state.fulfillment === 'pickup' ? state.pickupTime
          : undefined
      },
      payment: { token: paymentToken, tipAmount }
    };

    let data;
    if (DEMO_BUILD) {
      // Mirrors the /.netlify/functions/checkout DEMO_BUILD short-circuit
      // (see netlify/functions/checkout.js + _lib/demo.js) but resolved
      // entirely client-side. This prototype is meant to run as a
      // self-contained static site — hitting the real Netlify function
      // endpoint only works once it's deployed on Netlify with functions
      // enabled, so outside that hosting context "Place order" would
      // otherwise always fail. Flip DEMO_BUILD off in config.js once
      // real Toast credentials + Netlify functions are wired up.
      await new Promise(r => setTimeout(r, 900)); // mimics real network latency
      data = {
        orderGuid: 'demo-' + Date.now(),
        orderNumber: String(Math.floor(100 + Math.random() * 900)),
        status: 'IN_PROGRESS',
        demo: true
      };
    } else {
      const resp = await fetch('/.netlify/functions/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      data = await resp.json();

      if (!resp.ok) {
        state.submitError = data.error || 'Something went wrong placing your order. Please try again.';
        state.submitting = false;
        render();
        return;
      }
    }

    state.orderNumber = data.orderNumber;
    state.submitting = false;
    go('confirmation');
  } catch (err) {
    state.submitError = err.message || 'Something went wrong placing your order. Please try again.';
    state.submitting = false;
    render();
  }
}

document.addEventListener('click', (e) => {
  // The sheet backdrop's data-action="closeSheet" must only fire when the
  // dimmed backdrop itself is hit directly — never when a click bubbles up
  // to it from a button/input inside the sheet card. We can't solve this
  // with stopPropagation() on the sheet card (that would also stop these
  // same clicks from ever reaching this delegated listener, since it's the
  // only thing wiring up every button in the app — including everything in
  // the sheet itself: size/milk/sweetness, add-ons, quantity, add to cart).
  // So instead: closeSheet only runs when the actual click target is the
  // backdrop element, not a descendant of it.
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'closeSheet' && e.target !== el) return;
  handle(el.dataset);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const active = document.activeElement;
    if (active && active.id === 'addrInput') handle({ action: 'findCafe' });
    if (active && active.id === 'tableCodeInput') handle({ action: 'submitTableCode' });
  }
});

render();
