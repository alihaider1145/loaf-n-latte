/* Landing — the ONLY place a guest chooses pickup / delivery / dine-in.
   Nothing downstream re-asks this question; the branch list, address
   screen, and table-scan sequence all inherit state.fulfillment from here.
   This collapses what used to be a duplicated screen-1/screen-2 decision
   into a single point of entry. */

export function screenLanding(){
  return `
    <div class="scroll">
      <div class="brandmark">Loaf <em>n</em> Latte</div>
      <div style="height:18px"></div>
      <h1 class="page-title">How would you like to order?</h1>
      <div class="section-sub">Pick one — we'll take you straight there.</div>
      <div style="height:10px"></div>

      <button class="choice-card" data-action="pickFulfillment" data-value="pickup">
        <div class="choice-icon">PU</div>
        <div class="choice-body">
          <div class="choice-title">Pickup</div>
          <div class="choice-sub">Order ahead, collect at the counter</div>
          <div class="choice-meta">Ready in ~10 min</div>
        </div>
      </button>

      <button class="choice-card" data-action="pickFulfillment" data-value="delivery">
        <div class="choice-icon">DL</div>
        <div class="choice-body">
          <div class="choice-title">Delivery</div>
          <div class="choice-sub">Straight to your door</div>
          <div class="choice-meta">Type your address, we'll find your café</div>
        </div>
      </button>

      <button class="choice-card" data-action="pickFulfillment" data-value="dinein">
        <div class="choice-icon">DI</div>
        <div class="choice-body">
          <div class="choice-title">Dine-in</div>
          <div class="choice-sub">Order to your table</div>
          <div class="choice-meta">Scan the code on your table</div>
        </div>
      </button>
    </div>`;
}
