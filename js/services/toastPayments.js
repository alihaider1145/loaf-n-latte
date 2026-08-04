/**
 * Thin wrapper around Toast's hosted payment component (loaded via
 * <script src="https://js.toasttab.com/toast-payments.js"> in index.html).
 *
 * The frontend NEVER handles raw card numbers/CVV — Toast's iframe owns
 * that input surface entirely. All we do is mount it into a container and,
 * on submit, ask it for an opaque payment token to forward to our checkout
 * function.
 */

let toastPaymentInstance = null;

export function mountToastPayment(containerId){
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
  if (!toastPaymentInstance) throw new Error('Payment form not mounted');
  const result = await toastPaymentInstance.createToken();
  if (result.error) throw new Error(result.error.message || 'Card details invalid');
  return result.token;
}
