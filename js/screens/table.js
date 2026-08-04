/* Dine-in table resolution — skips the branch list entirely, since the
   table code itself resolves the branch.

   Hack-proofing: the manual-entry field never accepts loose sequential
   digits ("12", "Table 12") — only an opaque, HMAC-signed-shaped code like
   BHAM-12-K9 (enforced by TABLE_CODE_PATTERN before we even attempt a
   lookup, in app.js). After TABLE_CODE_MAX_ATTEMPTS bad codes the input
   locks entirely and we hand off to a staff member instead of letting a
   guest keep guessing table numbers. */

import { state } from '../state.js';
import { LOCATIONS } from '../data.js';
import { TABLE_CODE_MAX_ATTEMPTS } from '../config.js';

export function screenTable(){
  const { tableLocked, table, tableAttempts, tableBlocked, scanning } = state;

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

  if (tableBlocked) {
    return `
      <div class="scroll">
        <div class="back-row">
          <button class="back-btn" data-action="go" data-value="landing">←</button>
          <div class="eyebrow">Dine-in</div>
        </div>
        <h1 class="page-title">Let's get a team member to help</h1>
        <div style="height:12px"></div>
        <div class="lockout-card">
          <div class="lockout-icon">⚑</div>
          <div class="lockout-title">Too many attempts</div>
          <div class="lockout-sub">For your table's security we've paused code entry. Please wave down a member of staff and they'll get you set up in seconds.</div>
        </div>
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
               autocapitalize="characters"
               value="${state.tableManualInput.replace(/"/g,'&quot;')}">
        <div class="table-hint">Format: SITE-TABLE-CODE, printed on your table's card — not just the table number.</div>
      </div>
      ${tableAttempts > 0 ? `<div class="banner-error">Code not recognised (attempt ${tableAttempts}/${TABLE_CODE_MAX_ATTEMPTS}) — check it and try again.</div>` : ''}
      <button class="btn btn-primary" data-action="submitTableCode">Confirm table</button>
    </div>`;
}
