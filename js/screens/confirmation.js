import { state } from '../state.js';

// These step labels are cosmetic only — actual order status lives entirely
// in Toast (kitchen display, courier dispatch, etc). We are not polling or
// tracking anything here beyond what the confirmation response contained.
const PICKUP_STEPS = [
  { title: 'Order received', sub: 'Sent to the kitchen' },
  { title: 'Preparing', sub: "We're on it" },
  { title: 'Ready for pickup', sub: "We'll text you" }
];
const DELIVERY_STEPS = [
  { title: 'Order received', sub: 'Sent to the kitchen' },
  { title: 'Preparing', sub: "We're on it" },
  { title: 'Courier assigned', sub: 'Dispatched via Toast Delivery' },
  { title: 'On its way', sub: 'Track via your text updates' }
];
const DINEIN_STEPS = [
  { title: 'Order received', sub: 'Sent to the kitchen' },
  { title: 'Preparing', sub: "We're on it" },
  { title: 'On its way to your table', sub: '' }
];

function stepsFor(){
  if (state.fulfillment === 'delivery') return DELIVERY_STEPS;
  if (state.fulfillment === 'dinein') return DINEIN_STEPS;
  return PICKUP_STEPS;
}

export function screenConfirmation(){
  const steps = stepsFor();
  return `
    <div class="scroll">
      <div class="confirm-wrap">
        <div class="check-circle">✓</div>
        <h1 class="page-title">Order placed!</h1>
        <div class="order-num">Order #${state.orderNumber || '—'}</div>
      </div>

      <div class="tracker">
        ${steps.map((s, i) => `
          <div class="track-step">
            <div class="track-dot ${i < 1 ? 'done' : i === 1 ? 'now' : 'pending'}">${i < 1 ? '✓' : i + 1}</div>
            <div>
              <div class="track-title">${s.title}</div>
              ${s.sub ? `<div class="track-sub">${s.sub}</div>` : ''}
            </div>
          </div>`).join('')}
      </div>

      <div class="fade-note">Status updates come straight from Toast to your phone — this screen won't refresh live.</div>

      <div style="height:16px"></div>
      <button class="btn btn-ghost" data-action="newOrder">Start a new order</button>
    </div>`;
}
