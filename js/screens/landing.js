import { nowHour } from '../app.js';

export function screenLanding(){
  const hour = nowHour;
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return `
    <div class="scroll">
      <div class="eyebrow">${greeting}</div>
      <h1 class="page-title">How would you like it today?</h1>
      <div style="height:18px"></div>
      <button class="choice-card" data-action="pickFulfillment" data-value="pickup">
        <div class="choice-icon">P</div>
        <div class="choice-body">
          <div class="choice-title">Pickup</div>
          <div class="choice-sub">Order ahead, skip the queue</div>
          <div class="choice-meta">Ready in ~8–12 min</div>
        </div>
      </button>
      <button class="choice-card" data-action="pickFulfillment" data-value="delivery">
        <div class="choice-icon">D</div>
        <div class="choice-body">
          <div class="choice-title">Delivery</div>
          <div class="choice-sub">Straight to your door</div>
          <div class="choice-meta">From £2.50 · 25–40 min</div>
        </div>
      </button>
      <button class="choice-card" data-action="pickFulfillment" data-value="dinein">
        <div class="choice-icon">T</div>
        <div class="choice-body">
          <div class="choice-title">Dine-in</div>
          <div class="choice-sub">We'll bring it to your table</div>
          <div class="choice-meta">Scan the code on your table</div>
        </div>
      </button>
    </div>`;
}
