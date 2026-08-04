import { state } from '../state.js';
import { LOCATIONS } from '../data.js';

function trackerStepsFor(fulfillment){
  if (fulfillment === 'delivery') {
    return [
      ['done', '✓', 'Order received', 'We\u2019ve got it'],
      ['now', '2', 'Preparing your order', 'Freshly made'],
      ['pending', '3', 'Out for delivery', 'Courier on the way'],
      ['pending', '4', 'Delivered', 'Enjoy!']
    ];
  }
  if (fulfillment === 'dinein') {
    return [
      ['done', '✓', 'Order received', 'We\u2019ve got it'],
      ['now', '2', 'Preparing your order', 'Freshly made'],
      ['pending', '3', 'Brought to your table', 'We\u2019ll bring it right over']
    ];
  }
  // pickup
  return [
    ['done', '✓', 'Order received', 'We\u2019ve got it'],
    ['now', '2', 'Preparing your order', 'Freshly made'],
    ['pending', '3', 'Ready for pickup', 'We\u2019ll have it waiting at the counter']
  ];
}

export function screenConfirmation(){
  const loc = state.location ? LOCATIONS[state.location] : null;
  const steps = trackerStepsFor(state.fulfillment);

  return `
    <div class="scroll">
      <div class="confirm-wrap">
        <div class="check-circle">✓</div>
        <h1 class="page-title">Order placed!</h1>
        <div class="order-num">Order #${state.orderNumber || '—'}</div>
      </div>

      <div class="tracker">
        ${steps.map(([status, num, title, sub]) => `
          <div class="track-step">
            <div class="track-dot ${status}">${status === 'done' ? '✓' : num}</div>
            <div>
              <div class="track-title">${title}</div>
              <div class="track-sub">${sub}</div>
            </div>
          </div>`).join('')}
      </div>

      ${loc ? `<div class="info-strip"><span>${loc.name}</span><span>${loc.phone}</span></div>` : ''}

      <button class="btn btn-primary" data-action="newOrder">Start a new order</button>
    </div>`;
}
