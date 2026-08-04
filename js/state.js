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
  tableLocked: false,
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
  roundUp: false,
  courierTipPct: 0,
  serviceTipPct: 0,
  orderNumber: null,
  orderStep: 0,
  scanning: false,
  submitting: false,         // true while the single checkout fetch() is in flight
  submitError: null
};

export let uidSeed = 1;
export function nextUid(){ return 'l' + (uidSeed++); }

export function resetForNewOrder(){
  Object.assign(state, {
    screen: 'landing', fulfillment: null, location: null, table: null, cart: [],
    addressResolved: false, addressText: '', tableAttempts: 0, tableLocked: false,
    orderNumber: null, orderStep: 0, roundUp: false, courierTipPct: 0, serviceTipPct: 0,
    submitting: false, submitError: null
  });
}
