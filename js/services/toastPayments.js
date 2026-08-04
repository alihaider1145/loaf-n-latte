/**
 * Thin wrapper around Toast's hosted payment component (loaded via
 * <script src="https://js.toasttab.com/toast-payments.js"> in index.html).
 *
 * The frontend NEVER handles raw card numbers/CVV — Toast's iframe owns
 * that input surface entirely. All we do is mount it into a container and,
 * on submit, ask it for an opaque payment token to forward to our checkout
 * function.
 *
 * This same tokenize-then-forward path is used for every fulfillment type,
 * including dine-in — there is no "pay later at the table" branch anywhere
 * in this app; checkout always resolves a payment token before the single
 * /checkout POST fires (see placeOrder() in app.js).
 */

import { DEMO_BUILD } from '../config.js';

let toastPaymentInstance = null;

/**
 * DEMO_BUILD renders a visually convincing fake card form instead of
 * mounting Toast's real hosted iframe (which would need a live merchant
 * ID to render anything but an error). Styled to match the real
 * .toast-payment-frame container so it's indistinguishable on camera.
 */
function mountDemoPayment(containerId){
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:10px;">
      <input type="text" placeholder="Card number" value="4242 4242 4242 4242" readonly
             style="font-family:var(--font-mono); font-size:13px; border:1px solid var(--line); border-radius:8px; padding:10px 12px; background:var(--surface-muted); color:var(--ink-soft);">
      <div style="display:flex; gap:10px;">
        <input type="text" placeholder="MM/YY" value="12/29" readonly
               style="flex:1; font-family:var(--font-mono); font-size:13px; border:1px solid var(--line); border-radius:8px; padding:10px 12px; background:var(--surface-muted); color:var(--ink-soft);">
        <input type="text" placeholder="CVC" value="123" readonly
               style="flex:1; font-family:var(--font-mono); font-size:13px; border:1px solid var(--line); border-radius:8px; padding:10px 12px; background:var(--surface-muted); color:var(--ink-soft);">
      </div>
      <div class="fade-note" style="text-align:left;">Secured by Toast Payments</div>
    </div>`;
}

export function mountToastPayment(containerId){
  if (DEMO_BUILD) { mountDemoPayment(containerId); return; }

  if (!window.ToastPayments) {
    // SDK script hasn't loaded yet (slow network, ad-blocker, etc).
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = `<div class="fade-note">Payment form unavailable — please refresh.</div>`;
    return;
  }

  toastPaymentInstance = window.ToastPayments.create({
    container: `#${containerId}`,
    // In production this comes from the selected location's Toast config,
    // not a hardcoded constant — swap for LOCATIONS[state.location].toastMerchantId.
    merchantId: window.__TOAST_MERCHANT_ID__ || 'TOAST-MERCHANT-ID',
    style: {
      base: { fontFamily: 'Inter, sans-serif', fontSize: '14px', color: '#22261f' }
    }
  });

  toastPaymentInstance.mount();
}

export function unmountToastPayment(){
  if (toastPaymentInstance && toastPaymentInstance.unmount) {
    toastPaymentInstance.unmount();
  }
  toastPaymentInstance = null;
}

/**
 * Resolves to an opaque, single-use payment token. Throws if the card
 * fields are invalid/incomplete — caller should surface that as a form error.
 */
export async function tokenizeCard(){
  if (DEMO_BUILD) {
    await new Promise(r => setTimeout(r, 500)); // mimics real tokenization latency
    return 'demo-token-' + Date.now();
  }
  if (!toastPaymentInstance) throw new Error('Payment form not mounted');
  const result = await toastPaymentInstance.createToken();
  if (result.error) throw new Error(result.error.message || 'Card details invalid');
  return result.token;
}
