/* Loaf n Latte — static catalog & location data.
   In production these two objects should eventually be replaced by a
   build-time pull from Toast's Menus API (out of scope for this pass —
   Toast remains source of truth for pricing).

   MODIFIER MODEL: only drinks (`drink: true`) carry real modifiers (size,
   milk) that change price — everything else in this catalog is a simple,
   single-SKU item with no options, so the UI can skip the customization
   sheet entirely and make it a one-tap add. If a food item ever needs a
   genuine modifier (e.g. "add bacon"), give it an `addons: [{name, price}]`
   array and the item sheet will pick that up automatically — until then,
   omit `addons` and it stays instant-add. */

export const LOCATIONS = {
  marble: {
    id: 'marble', short: 'Marble Arch', city: 'London', name: 'Marble Arch, London',
    line1: 'Marble Arch House, 44 Edgware Road', postcode: 'W2 2EH', phone: '+44 7789 215272',
    open: 7, close: 23, pickupEta: 12, deliveryFee: 2.50, deliveryEta: '25–40',
    // Postcode prefixes this branch services for delivery auto-resolution.
    // Real build: replace with a proper geo/postcode-district lookup or a
    // backend distance calculation — this is a deliberately simple demo stand-in.
    deliveryPostcodePrefixes: ['W', 'NW', 'SW', 'WC', 'EC', 'N', 'E', 'SE'],
    // Toast restaurant GUID — scopes the OAuth-authenticated menu/order/stock
    // calls to this specific location. Replace with the real value from the
    // Toast Web dashboard (Restaurant Info > Toast Web Access) at go-live.
    toastRestaurantGuid: 'TOAST-RESTAURANT-GUID-MARBLE'
  },
  bham: {
    id: 'bham', short: 'Birmingham', city: 'Birmingham', name: 'Birmingham',
    line1: 'Unit B, Building 67, Hooper Street', sub: 'Opposite Birmingham Treatment Centre',
    postcode: 'B18 7AP', phone: '+44 121 274 5496',
    open: 7, close: 21, pickupEta: 8, deliveryFee: 2.50, deliveryEta: '20–35',
    deliveryPostcodePrefixes: ['B', 'DY', 'WS', 'WV'],
    toastRestaurantGuid: 'TOAST-RESTAURANT-GUID-BHAM'
  }
};

// Simulated signed table tokens. In production these must be HMAC-signed +
// time-limited server-side (e.g. minted per-table by a scheduled Toast sync,
// or issued via a lightweight Netlify function) — never raw guessable codes.
// Client-side format is additionally constrained by TABLE_CODE_PATTERN in
// config.js so a guest can never even submit a bare "12" / "Table 12" guess.
export const TABLE_TOKENS = {
  'BHAM-12-K9': { location: 'bham', table: 12 },
  'MARB-05-Q2': { location: 'marble', table: 5 }
};

// Modifier price deltas for drinks — applied on top of the base (Medium /
// Oat) price and rounded to the nearest penny before the line is pushed
// into the cart, so combinations like Large + Almond never drift into
// sub-penny floating point totals.
export const SIZE_DELTA = { S: -0.30, M: 0, L: 0.50 };
export const MILK_DELTA = { Whole: 0, Oat: 0, Almond: 0.40, Skimmed: 0 };

export const MENU = {
  matcha: {
    label: 'Matcha', sub: 'Ceremonial-grade matcha, from Japan',
    items: [
      { id: 'm1', toastGuid: 'toast-item-m1', name: 'Iced Blueberry Matcha', price: 5.10, tag: 'Most popular', feature: true,
        img: 'https://images.squarespace-cdn.com/content/v1/6756c88b444cdb7cd1df19b9/12fb9930-0210-413d-9f0c-b7931c0220ac/loaf+n+latte+blueberry+matcha+latte.png',
        desc: 'Ceremonial-grade matcha, real blueberry, finished with oat milk foam.', drink: true },
      { id: 'm2', toastGuid: 'toast-item-m2', name: 'Pistachio Matcha', price: 4.90, tag: 'Hot / Iced', drink: true },
      { id: 'm3', toastGuid: 'toast-item-m3', name: 'White Choc Matcha', price: 4.80, tag: 'Hot / Iced', drink: true },
      { id: 'm4', toastGuid: 'toast-item-m4', name: 'Iced Strawberry Matcha', price: 5.10, tag: 'Iced only', drink: true },
      { id: 'm5', toastGuid: 'toast-item-m5', name: 'Matcha Latte', price: 4.50, tag: 'Hot / Iced', drink: true }
    ]
  },
  coffee: {
    label: 'Coffee', sub: 'Single-origin Colombian specialty beans',
    items: [
      { id: 'c1', toastGuid: 'toast-item-c1', name: 'Flat White', price: 3.70, tag: 'Hot / Iced', drink: true, feature: true,
        desc: 'Double espresso, silky steamed milk.' },
      { id: 'c2', toastGuid: 'toast-item-c2', name: 'Americano', price: 3.20, tag: 'Hot / Iced', drink: true },
      { id: 'c3', toastGuid: 'toast-item-c3', name: 'Cappuccino', price: 3.60, tag: 'Hot / Iced', drink: true },
      { id: 'c4', toastGuid: 'toast-item-c4', name: 'Latte', price: 3.70, tag: 'Hot / Iced', drink: true },
      { id: 'c5', toastGuid: 'toast-item-c5', name: 'Spanish Latte', price: 4.10, tag: 'Hot / Iced', drink: true },
      { id: 'c6', toastGuid: 'toast-item-c6', name: 'Pistachio Latte', price: 4.20, tag: 'Hot / Iced', drink: true }
    ]
  },
  sandwiches: {
    label: 'Sandwiches', sub: 'Specialty sandwiches, made fresh to order',
    items: [
      // Sriracha Chicken is a simple single-SKU sandwich — no modifiers —
      // so despite being "featured" it's a one-tap add, not a sheet.
      { id: 's1', toastGuid: 'toast-item-s1', name: 'Sriracha Chicken', price: 7.50, feature: true,
        img: 'https://images.squarespace-cdn.com/content/v1/6756c88b444cdb7cd1df19b9/7ef2750b-6d0c-44d4-bcd0-16dd7ab8d4f0/Sriracha+Chicken+Sandwich.png',
        desc: 'Spicy chicken breast, baked onion, tomato, rocket, cheddar & sriracha sauce.' },
      { id: 's2', toastGuid: 'toast-item-s2', name: 'Lamb Chimichurri', price: 8.50, tag: "Chef's pick" },
      { id: 's3', toastGuid: 'toast-item-s3', name: 'NY Philly Cheesesteak', price: 8.20 },
      { id: 's4', toastGuid: 'toast-item-s4', name: 'Southern Baked Chicken', price: 7.80 },
      { id: 's5', toastGuid: 'toast-item-s5', name: 'Chilli, Pesto & Halloumi', price: 6.90 },
      { id: 's6', toastGuid: 'toast-item-s6', name: 'Amazing Tuna', price: 6.50 }
    ]
  },
  breakfast: {
    label: 'Breakfast', sub: 'Served all day',
    items: [
      { id: 'b1', toastGuid: 'toast-item-b1', name: 'Ceylon Egg', price: 5.50 },
      { id: 'b2', toastGuid: 'toast-item-b2', name: 'Egg & Spinach Ranch', price: 5.80 },
      { id: 'b3', toastGuid: 'toast-item-b3', name: 'Halloumi & Pesto', price: 5.90 }
    ]
  },
  vegan: {
    label: 'Vegan', sub: 'Plant-based, fully vegan',
    items: [
      { id: 'v1', toastGuid: 'toast-item-v1', name: 'Falafel Tahini', price: 6.20 },
      { id: 'v2', toastGuid: 'toast-item-v2', name: 'Beyond Meat Burger', price: 7.90 },
      { id: 'v3', toastGuid: 'toast-item-v3', name: 'Fishless Finger', price: 6.80 }
    ]
  },
  sweet: {
    label: 'Sweet', sub: 'Baked daily in-house',
    items: [
      { id: 'w1', toastGuid: 'toast-item-w1', name: 'Blueberry Muffin', price: 3.20 },
      { id: 'w2', toastGuid: 'toast-item-w2', name: 'Butter Croissant', price: 2.80 },
      { id: 'w3', toastGuid: 'toast-item-w3', name: 'Cinnamon Swirl', price: 3.10 },
      { id: 'w4', toastGuid: 'toast-item-w4', name: 'Cheesecake Slice', price: 4.20 }
    ]
  }
};

export const CATS = Object.keys(MENU);

/** True if this item has any real modifier surface (size/milk for drinks,
 *  or an explicit addons list) — the only case the customization sheet
 *  should ever open for. Everything else is a one-tap add. */
export function hasOptions(item){
  return !!item.drink || !!(item.addons && item.addons.length);
}
