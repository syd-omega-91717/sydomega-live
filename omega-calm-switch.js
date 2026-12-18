(function () {
'use strict';
/* Calm switch: one visible control on the dashboard for the platform's EXISTING Calm mode (bg.js, window.OmegaCalm; per-viewer,
   stored in localStorage 'omega_calm', on unless the member turned it off). It owns no state and no key of its own: it reads
   OmegaCalm.on() and calls OmegaCalm.set(). Until now the only member-facing switch was a few clicks into Settings, so most
   members never knew Calm mode existed. The control is a plain static element in dashboard.html (outside every rule Calm uses
   to hide things), so a member who turns Calm off can still find it to turn it back on. If OmegaCalm is missing the control
   stays hidden rather than showing a switch that does nothing. DOM is textContent only. */
function paint(btn, state) {
  const on = window.OmegaCalm.on();
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  state.textContent = on ? 'On' : 'Off';
  btn.title = on ? 'Calm view hides extra panels and badges. Click to show everything.' : 'Click to switch Calm view on and hide extra panels and badges.';
}
function init() {
  const row = document.getElementById('cs-row'), btn = document.getElementById('cs-btn'), state = document.getElementById('cs-state');
  if (!row || !btn || !state || !window.OmegaCalm || typeof window.OmegaCalm.on !== 'function' || typeof window.OmegaCalm.set !== 'function') return;
  row.hidden = false;
  paint(btn, state);
  btn.addEventListener('click', () => { window.OmegaCalm.set(!window.OmegaCalm.on()); paint(btn, state); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
