/**
 * POST /.netlify/functions/checkout
 *
 * Single collapse-point for all three fulfillment flows (pickup, delivery,
 * dine-in). Responsibilities, and ONLY these responsibilities:
 *   1. Exchange TOAST_CLIENT_ID/TOAST_CLIENT_SECRET for an OAuth token.
 *   2. Map the frontend cart payload into a Toast Order Ingestion request.
 *   3. POST to Toast's /orders/v2/orders endpoint.
 *   4. Relay Toast's order confirmation (number, guid, status) back to the client.
 *
 * We do NOT: store orders, poll status, print tickets, dispatch couriers,
 * or manage loyalty balances — Toast owns all of that once this call succeeds.
 *
 * Card data is never present in this payload — the client tokenizes card
 * details client-side via Toast's hosted iframe SDK and only a payment
 * token/reference travels in the request body.
 */

const { TOAST_API_BASE, getToastToken } = require('./_lib/toastClient');
const { isDemoBuild, fakeOrderNumber, delay } = require('./_lib/demo');

/**
 * Maps our frontend cart/order shape to a Toast Order Ingestion payload.
 * Kept intentionally thin — Toast is the source of truth for pricing,
 * tax, and modifiers resolution server-side; we pass through what the
 * guest selected and let Toast validate/reconcile.
 */
function mapToToastOrder(body) {
  const { restaurantGuid, fulfillment, cart, guest, fulfillmentDetails, payment } = body;

  return {
    restaurantGuid,
    diningOption: fulfillment === 'pickup' ? 'TAKE_OUT'
      : fulfillment === 'delivery' ? 'DELIVERY'
      : 'DINE_IN',
    deliveryInfo: fulfillment === 'delivery' ? {
      address1: fulfillmentDetails.address
    } : undefined,
    table: fulfillment === 'dinein' ? {
      // Toast resolves the actual table GUID server-side from this reference;
      // we only forward the token the guest scanned/entered.
      reference: fulfillmentDetails.tableToken
    } : undefined,
    checks: [{
      selections: cart.map(line => ({
        itemGuid: line.itemId,
        quantity: line.qty,
        modifiers: line.optsText || undefined,
        specialRequest: line.notes || undefined
      })),
      customer: {
        firstName: guest.name,
        phone: guest.phone // bundled so Toast Loyalty SMS opt-in triggers natively
      },
      payments: [{
        // Client-side Toast iframe SDK produces this token — never raw card data.
        paymentToken: payment.token,
        tipAmount: payment.tipAmount || 0
      }]
    }]
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  // ---------- DEMO_BUILD short-circuit ----------
  // Skips OAuth + the real /orders/v2/orders call entirely and returns a
  // fabricated-but-realistic confirmation, so the full checkout flow can be
  // recorded/demoed without any Toast credentials configured. Remove this
  // block (or flip DEMO_BUILD off) before going live.
  if (isDemoBuild()) {
    await delay(900); // mimics real network latency so the loading state reads naturally on camera
    return {
      statusCode: 200,
      body: JSON.stringify({
        orderGuid: 'demo-' + Date.now(),
        orderNumber: fakeOrderNumber(),
        status: 'IN_PROGRESS',
        demo: true
      })
    };
  }

  try {
    const token = await getToastToken();
    const toastOrder = mapToToastOrder(body);

    const orderResp = await fetch(`${TOAST_API_BASE}/orders/v2/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Toast-Restaurant-External-ID': body.restaurantGuid,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(toastOrder)
    });

    const orderData = await orderResp.json();

    if (!orderResp.ok) {
      return {
        statusCode: orderResp.status,
        body: JSON.stringify({ error: 'Toast order rejected', detail: orderData })
      };
    }

    // Relay only what the confirmation screen needs — Toast's own guid/number
    // is the durable identifier; we don't persist a copy of it ourselves.
    return {
      statusCode: 200,
      body: JSON.stringify({
        orderGuid: orderData.guid,
        orderNumber: orderData.displayNumber || orderData.orderNumber,
        status: orderData.status
      })
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: 'Toast integration failure', message: err.message })
    };
  }
};