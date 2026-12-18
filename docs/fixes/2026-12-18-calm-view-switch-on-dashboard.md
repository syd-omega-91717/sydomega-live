### Dashboard: one visible Calm view switch for the existing Calm mode (2026-12-18)

**Why.** Calm mode already exists (`bg.js` `window.OmegaCalm`, localStorage `omega_calm`, on by default since 2026-10-04) and hides ambient extras and folds secondary panels. The only member-facing switches sat in Settings > Preferences (`omega-profile-settings.js:73-78`) and the profile SETTINGS tab, so a member who found the dashboard busy had no obvious control. A second "quiet mode" would have duplicated it, so none was built.

**Fix.** `omega-calm-switch.js` (new, loaded by `dashboard.html`) drives one static button, "Calm view: On/Off", at the top of the TODAY tab. It owns no state: it reads `OmegaCalm.on()` and calls `OmegaCalm.set()`. The control is outside every selector Calm hides, so it stays reachable when Calm is off. If `OmegaCalm` is missing it stays hidden. DOM is `textContent` only; type is 12px.

**Verified.** Headless Chromium on the real `dashboard.html`, starting with Calm on (default) and off (`omega_calm=0`): the control is visible in both states; each click flips `data-omega-calm` on `<html>`, the label, `aria-pressed` and the stored value; the Today panel stays visible; computed font size 12px; 0 page errors.

**Not done / not verified.** Other pages have no such control (only the dashboard). Not run against production. The contrast of the label on the live dark background was not measured separately beyond the runtime gate.
