import { state } from '../state.js';
import { LOCATIONS } from '../data.js';
import { fmt, cartTotal, serviceCharge } from '../app.js';
import { grandTotal } from './cart.js';

const PAYMENT_METHODS = [
  { id: 'applepay', label: 'Apple Pay' },
  { id: 'googlepay', label: 'Google Pay' },
  { id: 'card', label: 'Card' }
];

function timePickerHtml(){
  if (state.fulfillment === 'dinein') return '';
  const field = state.fulfillment === 'delivery' ? 'deliveryTime' : 'pickupTime';
  const loc = LOCATIONS[state.location];
  const label = state.fulfillment === 'delivery'
    ? `Deliver in ${loc.deliveryEta} min`
    : `Ready in ~${loc.pickupEta} min`;

  return `
    <div class="section-label">When</div>
    <div class="chip-row">
      <button class="opt-chip ${state[field]==='asap'?'selected':''}" data-action="setTime" data-value="${field}:asap">ASAP · ${label}</button>
      <button class="opt-chip ${state[field]==='schedule'?'selected':''}" data-action="setTime" data-value="${field}:schedule">Schedule</button>
    </div>`;
}

function guestInfoHtml(){
  return `
    <div class="section-label">Your details</div>
    <div class="field-group">
      <div class="field-caption">Name</div>
      <input id="guestName" type="text" placeholder="Full name" value="${state.name.replace(/"/g,'&quot;')}">
    </div>
    <div class="field-group">
      <div class="field-caption">Mobile number</div>
      <input id="guestPhone" type="tel" placeholder="+44 …" value="${state.phone.replace(/"/g,'&quot;')}">
      <div class="fade-note" style="text-align:left; margin-top:6px;">Used for order updates and your Toast Loyalty stamps.</div>
    </div>`;
}

function fulfillmentContextHtml(){
  if (state.fulfillment === 'delivery') {
    return `<div class="info-strip"><span>Delivering to</span><span>${state.addressText || '—'}</span></div>`;
  }
  if (state.fulfillment === 'pickup') {
    return `<div class="info-strip"><span>Pickup from</span><span>${LOCATIONS[state.location]?.name || '—'}</span></div>`;
  }
  if (state.fulfillment === 'dinein') {
    return `<div class="info-strip"><span>Table</span><span>${state.table?.table || '—'} · ${LOCATIONS[state.location]?.short || ''}</span></div>`;
  }
  return '';
}

function tipHtml(){
  const field = state.fulfillment === 'delivery' ? 'courierTipPct' : 'serviceTipPct';
  const label = state.fulfillment === 'delivery' ? 'Add a courier tip' : 'Add a tip';
  return `
    <div class="section-label">${label}</div>
    <div class="chip-row">
      ${[0, 10, 15, 20].map(pct => `
        <button class="opt-chip ${state[field]===pct?'selected':''}" data-action="setTip" data-value="${field}:${pct}">
          ${pct === 0 ? 'No tip' : pct + '%'}
        </button>`).join('')}
    </div>`;
}

function paymentHtml(){
  return `
    <div class="section-label">Payment</div>
    <div class="chip-row">
      ${PAYMENT_METHODS.map(m => `
        <button class="opt-chip ${state.payment===m.id?'selected':''}" data-action="setPayment" data-value="${m.id}">${m.label}</button>`).join('')}
    </div>
    ${state.payment === 'card' ? `
      <!-- Toast's hosted card iframe mounts here on render; we never see raw card data. -->
      <div class="toast-payment-frame" id="toastPaymentFrame"></div>
    ` : `
      <div class="fade-note">You'll confirm ${PAYMENT_METHODS.find(m=>m.id===state.payment).label} with your device on the next step.</div>
    `}`;
}

export function screenCheckout(){
  const tipField = state.fulfillment === 'delivery' ? 'courierTipPct' : 'serviceTipPct';
  const tipAmount = +(cartTotal() * (state[tipField] / 100)).toFixed(2);
  const fee = state.fulfillment === 'delivery' ? (LOCATIONS[state.location]?.deliveryFee || 0) : 0;
  const total = grandTotal() + tipAmount;

  const canSubmit = state.name.trim() && state.phone.trim() &&
    (state.payment !== 'card' || true) && // card readiness is verified at tokenize-time
    !state.submitting;

  return `
    <div class="scroll">
      <div class="back-row">
        <button class="back-btn" data-action="go" data-value="cart">←</button>
        <div class="eyebrow">Checkout</div>
      </div>
      <h1 class="page-title">Almost there</h1>
      <div style="height:8px"></div>

      ${fulfillmentContextHtml()}
      ${guestInfoHtml()}
      ${timePickerHtml()}
      ${tipHtml()}
      ${paymentHtml()}

      <div style="height:12px"></div>
      <div class="totals-row"><span>Subtotal</span><span>${fmt(cartTotal())}</span></div>
      ${fee > 0 ? `<div class="totals-row"><span>Delivery fee</span><span>${fmt(fee)}</span></div>` : ''}
      <div class="totals-row"><span>Service charge (10%)</span><span>${fmt(serviceCharge())}</span></div>
      ${tipAmount > 0 ? `<div class="totals-row"><span>Tip</span><span>${fmt(tipAmount)}</span></div>` : ''}
      <div class="totals-row total"><span>Total</span><span>${fmt(total)}</span></div>

      ${state.submitError ? `<div class="banner-error">${state.submitError}</div>` : ''}

      <div style="height:8px"></div>
      <button class="btn btn-primary" data-action="placeOrder" ${canSubmit ? '' : 'disabled'}>
        ${state.submitting ? 'Placing order…' : `Place order · ${fmt(total)}`}
      </button>
    </div>`;
}
