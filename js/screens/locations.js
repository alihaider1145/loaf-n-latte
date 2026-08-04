/* Branch list — pickup ONLY. Delivery resolves its branch automatically
   from the typed address (see screens/address.js) and dine-in resolves it
   from the scanned/entered table code (see screens/table.js), so neither
   of those flows ever reaches this screen. There is deliberately no
   pickup/delivery toggle here — fulfillment type was already decided on
   landing and isn't re-asked. */

import { LOCATIONS } from '../data.js';
import { isOpen } from '../app.js';

export function screenLocations(){
  const cards = Object.values(LOCATIONS).map(loc => {
    const open = isOpen(loc);
    return `
      <button class="loc-card" data-action="pickLocation" data-value="${loc.id}">
        <div class="loc-photo"></div>
        <div class="loc-body">
          <div class="loc-badge">${loc.short.slice(0,2).toUpperCase()}</div>
          <div>
            <div class="loc-name">${loc.name}</div>
            <div class="loc-addr">${loc.line1}${loc.sub ? ' · ' + loc.sub : ''}, ${loc.postcode}</div>
            <div class="${open ? 'status-open' : 'status-closed'}">${open ? 'Open now' : 'Closed'}</div>
            <div class="loc-eta">Pickup ready in ~${loc.pickupEta} min</div>
          </div>
        </div>
      </button>`;
  }).join('');

  return `
    <div class="scroll">
      <div class="back-row">
        <button class="back-btn" data-action="go" data-value="landing">←</button>
        <div class="eyebrow">Pickup</div>
      </div>
      <h1 class="page-title">Choose a café</h1>
      <div style="height:14px"></div>
      ${cards}
    </div>`;
}
