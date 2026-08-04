import { state } from '../state.js';
import { LOCATIONS } from '../data.js';

export function screenTable(){
  const { tableLocked, table, tableAttempts, scanning } = state;

  if (tableLocked && table) {
    const loc = LOCATIONS[table.location];
    return `
      <div class="scroll">
        <div class="eyebrow">Dine-in</div>
        <h1 class="page-title">Table ${table.table} confirmed</h1>
        <div class="banner-ok">${loc.name} · Table ${table.table}</div>
        <button class="btn btn-primary" data-action="go" data-value="menu">Continue to menu</button>
      </div>`;
  }

  return `
    <div class="scroll">
      <div class="back-row">
        <button class="back-btn" data-action="go" data-value="landing">←</button>
        <div class="eyebrow">Dine-in</div>
      </div>
      <h1 class="page-title">Scan the code on your table</h1>
      <div style="height:14px"></div>

      ${scanning ? `
        <div class="field-group" style="text-align:center; padding:30px 16px;">
          <div class="spinner"></div>
          <div class="fade-note">Scanning…</div>
        </div>
      ` : `
        <button class="btn btn-dark" data-action="startScan">Open camera to scan</button>
      `}

      <div class="section-label">Or enter the code manually</div>
      <div class="field-group">
        <input id="tableCodeInput" type="text" placeholder="e.g. BHAM-12-K9"
               value="${state.tableManualInput.replace(/"/g,'&quot;')}">
      </div>
      ${tableAttempts > 0 ? `<div class="banner-error">Code not recognised — check it and try again.</div>` : ''}
      <button class="btn btn-primary" data-action="submitTableCode">Confirm table</button>
    </div>`;
}
