import { state } from '../state.js';
import { LOCATIONS } from '../data.js';
import { fmt, cartTotal, serviceCharge, ctxBarHtml } from '../app.js';

function deliveryFee(){
  return state.fulfillment === 'delivery' ? (LOCATIONS[state.location]?.deliveryFee || 0) : 0;
}

export function grandTotal(){
  return cartTotal() + deliveryFee() + serviceCharge();
}

function lineHtml(line){
  return `
    <div class="line-item">
      <div class="line-thumb"></div>
      <div style="flex:1;">
        <div class="line-name">${line.name}</div>
        ${line.opts ? `<div class="line-opts">${line.opts}</div>` : ''}
        ${line.notes ? `<div class="line-opts">"${line.notes}"</div>` : ''}
        <div class="line-actions">
          <div class="qty-stepper">
            <button data-action="cartQty" data-value="${line.uid}:-1">−</button>
            <span>${line.qty}</span>
            <button data-action="cartQty" data-value="${line.uid}:1">+</button>
          </div>
          <button class="remove-x" data-action="cartRemove" data-value="${line.uid}">Remove</button>
        </div>
      </div>
      <div class="line-price">${fmt(line.price * line.qty)}</div>
    </div>`;
}

export function screenCart(){
  if (state.cart.length === 0) {
    return `
      ${ctxBarHtml()}
      <div class="scroll">
        <div class="back-row">
          <button class="back-btn" data-action="go" data-value="menu">←</button>
          <div class="eyebrow">Your cart</div>
        </div>
        <h1 class="page-title">Your cart is empty</h1>
        <div style="height:14px"></div>
        <button class="btn btn-primary" data-action="go" data-value="menu">Browse the menu</button>
      </div>`;
  }

  const fee = deliveryFee();
  const svc = serviceCharge();

  return `
    ${ctxBarHtml()}
    <div class="scroll">
      <div class="back-row">
        <button class="back-btn" data-action="go" data-value="menu">←</button>
        <div class="eyebrow">Your cart</div>
      </div>
      <h1 class="page-title">Review your order</h1>
      <div style="height:8px"></div>

      <div>${state.cart.map(lineHtml).join('')}</div>

      <div style="height:8px"></div>
      <div class="totals-row"><span>Subtotal</span><span>${fmt(cartTotal())}</span></div>
      ${fee > 0 ? `<div class="totals-row"><span>Delivery fee</span><span>${fmt(fee)}</span></div>` : ''}
      <div class="totals-row"><span>Service charge (10%)</span><span>${fmt(svc)}</span></div>
      <div class="totals-row total"><span>Total</span><span>${fmt(grandTotal())}</span></div>

      <div style="height:16px"></div>
      <button class="btn btn-primary" data-action="go" data-value="checkout">Go to checkout</button>
    </div>`;
}
