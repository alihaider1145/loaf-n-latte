import { state } from '../state.js';
import { MENU, CATS, LOCATIONS } from '../data.js';
import { fmt, cartTotal, cartCount } from '../app.js';
import { isSoldOut, isLimited } from '../services/menuAvailability.js';

function fulfillmentLabel(){
  if (state.fulfillment === 'pickup') return `Pickup · ${LOCATIONS[state.location]?.short || ''}`;
  if (state.fulfillment === 'delivery') return `Delivery · ${LOCATIONS[state.location]?.short || ''}`;
  if (state.fulfillment === 'dinein') return `Dine-in · Table ${state.table?.table || ''}`;
  return '';
}

function tabsHtml(){
  return `<div class="tabs">${CATS.map(c => `
    <button class="tab ${state.activeCat === c ? 'active' : ''}" data-action="setCat" data-value="${c}">
      ${MENU[c].label}
    </button>`).join('')}</div>`;
}

function featureCardHtml(item){
  const soldOut = isSoldOut(item);
  const limited = isLimited(item);
  return `
    <button class="feature-card ${soldOut ? 'sold-out' : ''}"
            data-action="${soldOut ? 'none' : 'openItem'}" data-value="${item.id}"
            ${soldOut ? 'aria-disabled="true"' : ''}>
      ${item.img
        ? `<div class="feature-photo" style="background-image:url('${item.img}')"></div>`
        : `<div class="feature-photo ph">${item.name.toUpperCase()}</div>`}
      <div class="feature-info">
        <div>
          <div class="feature-name">${item.name}</div>
          ${soldOut
            ? `<span class="sold-out-badge">Sold out</span>`
            : limited
              ? `<span class="limited-badge">Limited stock</span>`
              : item.tag ? `<span class="feature-tag">${item.tag}</span>` : ''}
        </div>
        <div class="feature-price">${fmt(item.price)}</div>
      </div>
    </button>`;
}

function miniCardHtml(item){
  const soldOut = isSoldOut(item);
  const limited = isLimited(item);
  const inCart = state.cart.filter(l => l.itemId === item.id && !l.opts).reduce((s,l)=>s+l.qty,0);

  return `
    <button class="mini-card ${soldOut ? 'sold-out' : ''}"
            data-action="${soldOut ? 'none' : 'openItem'}" data-value="${item.id}"
            ${soldOut ? 'aria-disabled="true"' : ''}>
      <div class="mini-name">${item.name}</div>
      ${soldOut
        ? `<span class="sold-out-badge">Sold out</span>`
        : limited
          ? `<span class="limited-badge">Limited</span>`
          : item.tag ? `<span class="mini-tag">${item.tag}</span>` : ''}
      <div class="mini-row">
        <span class="mini-price">${fmt(item.price)}</span>
        ${soldOut
          ? `<span class="qty-add disabled" aria-hidden="true">–</span>`
          : inCart > 0
            ? `<div class="qty-stepper" onclick="event.stopPropagation()">
                 <button data-action="quickQty" data-value="${item.id}:-1">−</button>
                 <span>${inCart}</span>
                 <button data-action="quickQty" data-value="${item.id}:1">+</button>
               </div>`
            : `<button class="qty-add" data-action="quickAdd" data-value="${item.id}" onclick="event.stopPropagation()">+</button>`}
      </div>
    </button>`;
}

export function screenMenu(){
  const cat = MENU[state.activeCat];
  const featured = cat.items.filter(i => i.feature);
  const rest = cat.items.filter(i => !i.feature);

  const count = cartCount();

  return `
    <div class="ctx-bar" data-action="go" data-value="landing">
      <span>${fulfillmentLabel()}</span>
      <span class="arrow">Change ›</span>
    </div>
    ${tabsHtml()}
    <div class="scroll" style="padding-top:8px;">
      <div class="section-label">${cat.label}</div>
      <div class="section-sub">${cat.sub}</div>

      ${featured.map(featureCardHtml).join('')}

      <div class="grid2">
        ${rest.map(miniCardHtml).join('')}
      </div>
    </div>
    ${count > 0 ? `
      <div class="cart-bar" data-action="go" data-value="cart">
        <div class="cart-bar-left">
          <div class="cart-count">${count}</div>
          <strong>View cart</strong>
        </div>
        <strong>${fmt(cartTotal())}</strong>
      </div>` : ''}
    ${itemSheetHtml()}`;
}

function findItem(id){
  for (const c of CATS) {
    const found = MENU[c].items.find(i => i.id === id);
    if (found) return found;
  }
  return null;
}

function itemSheetHtml(){
  if (!state.sheetItemId) return '';
  const item = findItem(state.sheetItemId);
  if (!item) return '';

  // Defensive: if stock flips to sold-out while the sheet is already open
  // (poll tick lands mid-browse), block adding rather than trusting stale UI.
  const soldOut = isSoldOut(item);

  return `
    <div class="sheet-backdrop" data-action="closeSheet">
      <div class="sheet" onclick="event.stopPropagation()">
        <div class="sheet-handle"></div>
        ${item.img ? `<div class="feature-photo" style="background-image:url('${item.img}'); border-radius:12px; height:150px;"></div>` : ''}
        <h1 class="page-title" style="margin-top:14px;">${item.name}</h1>
        ${item.desc ? `<div class="section-sub">${item.desc}</div>` : ''}

        ${soldOut ? `
          <div class="banner-error">This item just sold out. Please pick something else.</div>
        ` : item.drink ? `
          <div class="opt-label">Size</div>
          <div class="opt-row">
            ${['S','M','L'].map(s => `
              <button class="opt-chip ${state.sheetSize===s?'selected':''}" data-action="sheetSet" data-value="size:${s}">${s}</button>`).join('')}
          </div>
          <div class="opt-label">Milk</div>
          <div class="opt-row">
            ${['Whole','Oat','Almond','Skimmed'].map(m => `
              <button class="opt-chip ${state.sheetMilk===m?'selected':''}" data-action="sheetSet" data-value="milk:${m}">${m}</button>`).join('')}
          </div>
          <div class="opt-label">Sweetness</div>
          <div class="opt-row">
            ${['Regular','Less sweet','No sugar'].map(s => `
              <button class="opt-chip ${state.sheetSweet===s?'selected':''}" data-action="sheetSet" data-value="sweet:${s}">${s}</button>`).join('')}
          </div>
        ` : `
          <div class="opt-label">Add-ons</div>
          <div class="opt-row">
            ${['Extra cheese','Avocado','Bacon'].map(a => `
              <button class="opt-chip addon ${state.sheetAddons.includes(a)?'selected':''}" data-action="sheetToggleAddon" data-value="${a}">${a}</button>`).join('')}
          </div>
        `}

        ${!soldOut ? `
          <div class="opt-label">Notes</div>
          <textarea rows="2" id="sheetNotes" placeholder="Any special requests?">${state.sheetNotes}</textarea>

          <div style="height:16px"></div>
          <div class="btn-row">
            <div class="qty-stepper" style="padding:6px 10px;">
              <button data-action="sheetQty" data-value="-1">−</button>
              <span>${state.sheetQty}</span>
              <button data-action="sheetQty" data-value="1">+</button>
            </div>
          </div>
          <div style="height:12px"></div>
          <button class="btn btn-primary" data-action="addToCart">
            Add to cart · ${fmt(item.price * state.sheetQty)}
          </button>
        ` : `
          <button class="btn btn-ghost" data-action="closeSheet">Close</button>
        `}
      </div>
    </div>`;
}
