import { state, resetForNewOrder, nextUid } from './state.js';
import { LOCATIONS, TABLE_TOKENS, MENU, CATS } from './data.js';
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

export function cartTotal(){ return state.cart.reduce((sum, l) => sum + l.price * l.qty, 0); }
export function cartCount(){ return state.cart.reduce((sum, l) => sum + l.qty, 0); }
export function serviceCharge(){ return +(cartTotal() * 0.10).toFixed(2); }

export function go(screen){ state.screen = screen; render(); window.scrollTo(0, 0); }

function findItem(id){
  for (const c of CATS) {
    const found = MENU[c].items.find(i => i.id === id);
    if (found) return found;
  }
  return null;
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
  if (tableCodeInput) tableCodeInput.oninput = (e) => { state.tableManualInput = e.target.value; };

  const sheetNotes = document.getElementById('sheetNotes');
  if (sheetNotes) sheetNotes.oninput = (e) => { state.sheetNotes = e.target.value; };

  const guestName = document.getElementById('guestName');
  if (guestName) guestName.oninput = (e) => { state.name = e.target.value; };

  const guestPhone = document.getElementById('guestPhone');
  if (guestPhone) guestPhone.oninput = (e) => { state.phone = e.target.value; };
}

/* ===================== ACTION DISPATCH =====================
   Mirrors the prototype's single data-action/data-value delegation pattern.
   Every interactive element in the templates carries data-action (+ optional
   data-value) instead of inline handlers. */
function handle(ds){
  const action = ds.action, value = ds.value;
  switch (action) {
    case 'pickFulfillment':
      state.fulfillment = value;
      if (value === 'pickup') go('locations');
      else if (value === 'delivery') go('address');
      else if (value === 'dinein') go('table');
      break;

    case 'go': go(value); break;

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
      // Simplified nearest-café resolution for the prototype's data set —
      // a real build geocodes addressText and picks by distance.
      state.location = 'marble';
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
      const input = document.getElementById('tableCodeInput');
      const code = (input ? input.value : state.tableManualInput).trim().toUpperCase();
      const match = TABLE_TOKENS[code];
      if (match) {
        state.table = match;
        state.tableCode = code;
        state.location = match.location;
        state.tableLocked = true;
        state.tableAttempts = 0;
      } else {
        state.tableAttempts += 1;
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
      if (!item || isSoldOut(item)) break; // guard: never open a sheet for a sold-out item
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
      state.cart.push({
        uid: nextUid(), itemId: item.id, name: item.name, price: item.price,
        qty: state.sheetQty, opts, optsText: opts, notes: state.sheetNotes
      });
      state.sheetItemId = null;
      render();
      break;
    }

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

/**
 * Single collapse-point to Toast for every fulfillment type. Tokenizes card
 * details via Toast's iframe (if that's the chosen method), builds one
 * payload, fires exactly one fetch() to our Netlify function, and relays
 * Toast's own order confirmation back into state. We never fabricate an
 * order number or track status ourselves beyond this.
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

    const tipField = state.fulfillment === 'delivery' ? 'courierTipPct' : 'serviceTipPct';
    const tipAmount = +(cartTotal() * (state[tipField] / 100)).toFixed(2);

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
        time: state.fulfillment === 'delivery' ? state.deliveryTime : state.pickupTime
      },
      payment: { token: paymentToken, tipAmount }
    };

    const resp = await fetch('/.netlify/functions/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await resp.json();

    if (!resp.ok) {
      state.submitError = data.error || 'Something went wrong placing your order. Please try again.';
      state.submitting = false;
      render();
      return;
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
  const el = e.target.closest('[data-action]');
  if (!el) return;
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
