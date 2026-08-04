/* Checkout — the form itself changes shape depending on state.fulfillment:
 *
 *   Pickup:   no address, no courier tip. Counter tipping shows as a single
 *             "Round up for the team" chip (UK quick-service convention)
 *             instead of a percentage-tip row.
 *   Delivery: no table/pickup-time fields. Courier tip chips (0/10/15/20%)
 *             replace the round-up chip. Address is shown read-only —
 *             already confirmed on the address screen.
 *   Dine-in:  no address, no time picker, no tip section at all — just
 *             table confirmation + payment. Payment is ALWAYS taken up
 *             front here; there is no "add to my tab" option anywhere in
 *             this flow, by design (see placeOrder() in app.js).
 *
 * Payment methods themselves (Apple Pay / Google Pay / card) are the same
 * across all three — only the surrounding fields differ.
 */

import { state } from '../state.js';
import { LOCATIONS } from '../data.js';
import { fmt, cartTotal, serviceCharge, ctxBarHtml, roundUpAmount } from '../app.js';
import { grandTotal } from './cart.js';

function timeChipsHtml(field, labelAsap){
  const val = state[field];
  const options = [['asap', labelAsap], ['15', 'In 15 min'], ['30', 'In 30 min'], ['60', 'In 1 hour']];
  return `
    <div class="chip-row">
      ${options.map(([v, label]) => `
        <button class="opt-chip ${val===v?'selected':''}" data-action="setTime" data-value="${field}:${v}">${label}</button>`).join('')}
    </div>`;
}

function paymentRowsHtml(){
  const methods = [
    ['applepay', 'Apple Pay'],
    ['googlepay', 'Google Pay'],
    ['card', 'Credit / Debit card']
  ];
  return methods.map(([val, label]) => `
    <button class="radio-row" data-action="setPayment" data-value="${val}">
      <span>${label}</span>
      <div class="radio-circle ${state.payment===val?'on':''}"></div>
    </button>`).join('');
}

function roundUpChipHtml(){
  const amount = roundUpAmount();
  const on = state.roundUp;
  return `
    <button class="roundup-chip ${on?'on':''}" data-action="toggleRoundUp">
      <div>
        <div class="roundup-title">Round up for the team</div>
        <div class="roundup-sub">100% goes to the in-store staff pot</div>
      </div>
      <div style="display:flex; align-items:center; gap:10px;">
        ${amount > 0 ? `<span class="roundup-amount">+${fmt(amount)}</span>` : ''}
        <div class="toggle-pill ${on?'on':''}"></div>
      </div>
    </button>`;
}

function courierTipChipsHtml(){
  const pct = state.courierTipPct;
  return `
    <div class="chip-row">
      ${[0,10,15,20].map(p => `
        <button class="opt-chip ${pct===p?'selected':''}" data-action="setTip" data-value="courierTipPct:${p}">${p===0?'No tip':p+'%'}</button>`).join('')}
    </div>`;
}

export function screenCheckout(){
  const { fulfillment } = state;
  const svc = serviceCharge();
  const fee = fulfillment === 'delivery' ? (LOCATIONS[state.location]?.deliveryFee || 0) : 0;

  let tipAmount = 0;
  if (fulfillment === 'delivery') tipAmount = +(cartTotal() * (state.courierTipPct/100)).toFixed(2);
  else if (fulfillment === 'pickup' && state.roundUp) tipAmount = roundUpAmount();

  const total = grandTotal() + tipAmount;
  const canSubmit = state.name.trim() && state.phone.trim() && !state.submitting;

  return `
    ${ctxBarHtml()}
    <div class="scroll">
      <div class="back-row">
        <button class="back-btn" data-action="go" data-value="cart">←</button>
        <div class="eyebrow">Checkout</div>
      </div>
      <h1 class="page-title">Almost there</h1>
      <div style="height:8px"></div>

      <div class="field-group">
        <div class="field-caption">Your details</div>
        <input id="guestName" type="text" placeholder="Full name" value="${state.name.replace(/"/g,'&quot;')}" style="margin-bottom:8px;">
        <input id="guestPhone" type="tel" placeholder="Mobile number" value="${state.phone.replace(/"/g,'&quot;')}">
      </div>

      ${fulfillment === 'pickup' ? `
        <div class="field-group">
          <div class="field-caption">Pickup from</div>
          <div class="field-static">${LOCATIONS[state.location]?.name || ''}</div>
        </div>
        <div class="opt-label">When</div>
        ${timeChipsHtml('pickupTime', 'ASAP')}
      ` : ''}

      ${fulfillment === 'delivery' ? `
        <div class="field-group">
          <div class="field-caption">Delivering to</div>
          <div class="field-static">${state.addressText}</div>
        </div>
        <div class="opt-label">When</div>
        ${timeChipsHtml('deliveryTime', 'Standard')}
      ` : ''}

      ${fulfillment === 'dinein' ? `
        <div class="field-group">
          <div class="field-caption">Serving to</div>
          <div class="field-static">${LOCATIONS[state.location]?.name || ''} · Table ${state.table?.table || ''}</div>
        </div>
      ` : ''}

      <div class="opt-label">Payment</div>
      <div class="field-group" style="padding:2px 16px;">
        ${paymentRowsHtml()}
      </div>
      ${state.payment === 'card' ? `<div id="toastPaymentFrame" class="toast-payment-frame"></div>` : ''}
      ${fulfillment === 'dinein' ? `<div class="fade-note" style="margin-top:-6px; margin-bottom:14px;">Payment is taken now — dine-in orders can't be added to an open tab.</div>` : ''}

      ${fulfillment === 'pickup' ? `
        <div class="opt-label">Tip</div>
        ${roundUpChipHtml()}
        <div style="height:14px"></div>
      ` : ''}

      ${fulfillment === 'delivery' ? `
        <div class="opt-label">Tip your courier</div>
        ${courierTipChipsHtml()}
        <div style="height:14px"></div>
      ` : ''}

      <div class="totals-row"><span>Subtotal</span><span>${fmt(cartTotal())}</span></div>
      ${fee > 0 ? `<div class="totals-row"><span>Delivery fee</span><span>${fmt(fee)}</span></div>` : ''}
      <div class="totals-row"><span>Service charge (10%)</span><span>${fmt(svc)}</span></div>
      ${tipAmount > 0 ? `<div class="totals-row"><span>Tip</span><span>${fmt(tipAmount)}</span></div>` : ''}
      <div class="totals-row total"><span>Total</span><span>${fmt(total)}</span></div>

      ${state.submitError ? `<div class="banner-error">${state.submitError}</div>` : ''}

      <div style="height:8px"></div>
      <button class="btn btn-primary" data-action="placeOrder" ${canSubmit ? '' : 'disabled'}>
        ${state.submitting ? 'Placing order…' : `Place order · ${fmt(total)}`}
      </button>
    </div>`;
}
