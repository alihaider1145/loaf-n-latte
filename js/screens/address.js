/* Delivery address — skips the branch list entirely. The guest types their
   address, we resolve which café services that radius (resolveDeliveryBranch
   in app.js — a real build hands this to a backend geocode/distance call)
   and confirm it inline before continuing. */

import { state } from '../state.js';
import { LOCATIONS } from '../data.js';

export function screenAddress(){
  const resolved = state.addressResolved;
  const loc = resolved ? LOCATIONS[state.location] : null;

  return `
    <div class="scroll">
      <div class="back-row">
        <button class="back-btn" data-action="go" data-value="landing">←</button>
        <div class="eyebrow">Delivery</div>
      </div>
      <h1 class="page-title">Where should we deliver?</h1>
      <div style="height:14px"></div>

      <div class="field-group">
        <div class="field-caption">Delivery address</div>
        <input id="addrInput" type="text" placeholder="Start typing your address…"
               value="${state.addressText.replace(/"/g,'&quot;')}">
      </div>

      ${!resolved ? `
        <button class="btn btn-primary" data-action="findCafe">Find nearby café</button>
      ` : `
        <div class="banner-ok">Delivering from ${loc.name} · from £${loc.deliveryFee.toFixed(2)} · ${loc.deliveryEta} min</div>
        <button class="btn btn-primary" data-action="go" data-value="menu">Continue to menu</button>
      `}
    </div>`;
}
