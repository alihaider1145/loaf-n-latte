/* Loaf n Latte — central mutable app state.
   Single source of truth for the frontend session. Nothing here is persisted
   server-side; once an order is placed, Toast owns all further state. */

export const state = {
  screen: 'landing',
  fulfillment: null,        // 'pickup' | 'delivery' | 'dinein'
  location: null,
  addressText: '',
  addressResolved: false,
  tableManualInput: '',
  tableAttempts: 0,
  tableBlocked: false,      // true after TABLE_CODE_MAX_ATTEMPTS bad codes — input disabled, "call staff" shown
  tableLocked: false,       // true once a valid table code has been resolved & confirmed
  table: null,              // { location, table }
  tableCode: null,          // the raw signed token string that resolved `table`
  activeCat: 'matcha',
  cart: [],
  sheetItemId: null,
  sheetSize: 'M', sheetMilk: 'Oat', sheetSweet: 'Regular', sheetAddons: [], sheetNotes: '', sheetQty: 1,
  editUid: null,
  name: '', phone: '',
  pickupTime: 'asap',
  deliveryTime: 'asap',
  payment: 'applepay',       // UI selection only; actual tokenization via Toast iframe
  roundUp: false,            // pickup-only "round up for the team" chip
  courierTipPct: 0,          // delivery-only
  serviceTipPct: 0,          // unused now that pickup uses roundUp instead of a % chip; kept for back-compat
  orderNumber: null,
  orderStep: 0,
  scanning: false,
  submitting: false,         // true while the single checkout fetch() is in flight
  submitError: null
};

export let uidSeed = 1;
export function nextUid(){ return 'l' + (uidSeed++); }

/** Full reset — used after a completed order, from the confirmation screen's
 *  "Start a new order" button. Wipes fulfillment, cart, and location so the
 *  guest starts a clean session. */
export function resetForNewOrder(){
  Object.assign(state, {
    screen: 'landing', fulfillment: null, location: null, table: null, tableCode: null, cart: [],
    addressResolved: false, addressText: '', tableManualInput: '', tableAttempts: 0,
    tableBlocked: false, tableLocked: false,
    orderNumber: null, orderStep: 0, roundUp: false, courierTipPct: 0, serviceTipPct: 0,
    submitting: false, submitError: null
  });
}

/** Partial reset — used by the context bar's "Change" link so a guest can
 *  switch branch/fulfillment type mid-session WITHOUT losing their cart. */
export function resetForFulfillmentChange(){
  Object.assign(state, {
    screen: 'landing', fulfillment: null, location: null, table: null, tableCode: null,
    addressResolved: false, addressText: '', tableManualInput: '', tableAttempts: 0,
    tableBlocked: false, tableLocked: false
  });
}
