import { state } from '../state.js';
import { MENU, CATS, hasOptions, SIZE_DELTA, MILK_DELTA } from '../data.js';
import { fmt, cartTotal, cartCount, ctxBarHtml, roundToPenny } from '../app.js';
import { isSoldOut, isLimited } from '../services/menuAvailability.js';

function tabsHtml(){
  return `<div class="tabs">${CATS.map(c => `
    <button class="tab ${state.activeCat === c ? 'active' : ''}" data-action="setCat" data-value="${c}">
      ${MENU[c].label}
    </button>`).join('')}</div>`;
}

/** Quantity control shared by feature and mini cards: a "+" one-tap add
 *  when nothing's in the cart yet, or a stepper once it is. Used for BOTH
 *  card sizes now that "instant add" isn't mini-card-only. */
function qtyControlHtml(item, soldOut){
  if (soldOut) return `<span class="qty-add disabled" aria-hidden="true">–</span>`;
  const inCart = state.cart.filter(l => l.itemId === item.id && !l.opts).reduce((s,l)=>s+l.qty,0);
  if (inCart > 0) {
    return `<div class="qty-stepper">
               <button data-action="quickQty" data-value="${item.id}:-1">−</button>
               <span>${inCart}</span>
               <button data-action="quickQty" data-value="${item.id}:1">+</button>
             </div>`;
  }
  return `<button class="qty-add" data-action="quickAdd" data-value="${item.id}">+</button>`;
}

function badgeHtml(item, soldOut, limited){
  if (soldOut) return `<span class="sold-out-badge">Sold out</span>`;
  if (limited) return `<span class="limited-badge">Limited stock</span>`;
  return item.tag ? `<span class="feature-tag">${item.tag}</span>` : '';
}

function featureCardHtml(item){
  const soldOut = isSoldOut(item);
  const limited = isLimited(item);
  const opensSheet = !soldOut && hasOptions(item);

  return `
    <div class="feature-card ${soldOut ? 'sold-out' : ''}">
      ${item.img
        ? `<div class="feature-photo" style="background-image:url('${item.img}')"></div>`
        : `<div class="feature-photo ph"></div>`}
      <div class="feature-info">
        <button class="feature-main ${opensSheet ? 'opens-sheet' : ''}"
                data-action="${opensSheet ? 'openItem' : 'none'}" data-value="${item.id}"
                ${soldOut ? 'aria-disabled="true"' : ''}>
          <div class="feature-name">${item.name}</div>
          ${badgeHtml(item, soldOut, limited)}
        </button>
        <div class="feature-price-row">
          <span class="feature-price">${fmt(item.price)}</span>
          ${opensSheet
            ? `<button class="qty-add" data-action="openItem" data-value="${item.id}">›</button>`
            : qtyControlHtml(item, soldOut)}
        </div>
      </div>
    </div>`;
}

function miniCardHtml(item){
  const soldOut = isSoldOut(item);
  const limited = isLimited(item);
  const opensSheet = !soldOut && hasOptions(item);

  return `
    <div class="mini-card ${soldOut ? 'sold-out' : ''}">
      <button class="mini-main ${opensSheet ? 'opens-sheet' : ''}"
              data-action="${opensSheet ? 'openItem' : 'none'}" data-value="${item.id}"
              ${soldOut ? 'aria-disabled="true"' : ''}>
        <div class="mini-name">${item.name}</div>
        ${soldOut
          ? `<span class="sold-out-badge">Sold out</span>`
          : limited
            ? `<span class="limited-badge">Limited</span>`
            : item.tag ? `<span class="mini-tag">${item.tag}</span>` : ''}
      </button>
      <div class="mini-row">
        <span class="mini-price">${fmt(item.price)}</span>
        ${opensSheet
          ? `<button class="qty-add" data-action="openItem" data-value="${item.id}">›</button>`
          : qtyControlHtml(item, soldOut)}
      </div>
    </div>`;
}

export function screenMenu(){
  const cat = MENU[state.activeCat];
  const featured = cat.items.filter(i => i.feature);
  const rest = cat.items.filter(i => !i.feature);

  const count = cartCount();

  return `
    ${ctxBarHtml()}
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
      <button class="cart-bar" data-action="go" data-value="cart">
        <div class="cart-bar-left">
          <div class="cart-count">${count}</div>
          <strong>View cart</strong>
        </div>
        <strong>${fmt(cartTotal())}</strong>
      </button>` : ''}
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

  const livePrice = item.drink
    ? roundToPenny(item.price + (SIZE_DELTA[state.sheetSize] || 0) + (MILK_DELTA[state.sheetMilk] || 0))
    : item.price + (item.addons || []).filter(a => state.sheetAddons.includes(a.name)).reduce((s,a)=>s+a.price,0);

  return `
    <div class="sheet-backdrop" data-action="closeSheet">
      <div class="sheet">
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
              <button class="opt-chip ${state.sheetSize===s?'selected':''}" data-action="sheetSet" data-value="size:${s}">
                ${s}${SIZE_DELTA[s] ? `<span class="delta">${SIZE_DELTA[s] > 0 ? '+' : ''}£${SIZE_DELTA[s].toFixed(2)}</span>` : ''}
              </button>`).join('')}
          </div>
          <div class="opt-label">Milk</div>
          <div class="opt-row">
            ${['Whole','Oat','Almond','Skimmed'].map(m => `
              <button class="opt-chip ${state.sheetMilk===m?'selected':''}" data-action="sheetSet" data-value="milk:${m}">
                ${m}${MILK_DELTA[m] ? `<span class="delta">+£${MILK_DELTA[m].toFixed(2)}</span>` : ''}
              </button>`).join('')}
          </div>
          <div class="opt-label">Sweetness</div>
          <div class="opt-row">
            ${['Regular','Less sweet','No sugar'].map(s => `
              <button class="opt-chip ${state.sheetSweet===s?'selected':''}" data-action="sheetSet" data-value="sweet:${s}">${s}</button>`).join('')}
          </div>
        ` : (item.addons && item.addons.length ? `
          <div class="opt-label">Add-ons</div>
          <div class="opt-row">
            ${item.addons.map(a => `
              <button class="opt-chip addon ${state.sheetAddons.includes(a.name)?'selected':''}" data-action="sheetToggleAddon" data-value="${a.name}">
                ${a.name}<span class="delta">+£${a.price.toFixed(2)}</span>
              </button>`).join('')}
          </div>
        ` : '')}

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
            Add to cart · ${fmt(livePrice * state.sheetQty)}
          </button>
        ` : `
          <button class="btn btn-ghost" data-action="closeSheet">Close</button>
        `}
      </div>
    </div>`;
}
