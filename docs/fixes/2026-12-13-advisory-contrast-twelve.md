### Twelve 3-4.5:1 advisory contrast findings cleared (2026-12-13)

**Why.** `verify-runtime.js --contrast-detail --pages standing-dashboard.html,personal-intelligence.html,platform-kernel.html,verify-deployment.html` listed the 12 advisories recorded in `GAP_ANALYSIS.md` §S:
- `dashboard.html:67` `.kpi-sub` (8 elements, reached via `standing-dashboard.html` redirect): `color:rgba(138,134,118,.5)` on `rgb(44,40,34)` = 4.01:1 at 12px.
- `omega-living-intelligence.css` `.oli-footer` `#77736a` on `rgb(37,18,15)` = 3.79:1.
- `.oli-button` `#e8c97a` on a measured `rgb(107,107,107)` = 3.32:1. The button had no background of its own and the grey came from no rule I could find.
- `platform-kernel.html` `.bad` `#c4453c` on `rgb(12,12,18)` = 3.96:1.
- `verify-deployment.html` `.fail` `#f00` on `rgb(35,20,14)` = 4.46:1.

**Fix.** Lightness, not alpha (the scanner reads full opacity): `.kpi-sub` solid `#a39f8c` (5.51:1); `.oli-footer` `#a09c90` (6.53:1); `.oli-button` explicit `background:#0a0a0f`; `.bad` `#cf6760` (5.35:1, the value already used for the manifest accents); `.fail` `#ff5c5c` (5.89:1).

**Verified.** Same command after the edits: `RUNTIME VERIFICATION: PASS (4 pages)`, no `CONTRAST` lines, no contrast advisory. `python3 scripts/audit.py`: 0 critical / 8 warnings, unchanged.

**Not done / not verified.** Only these four pages were re-measured. The full `--all` sweep was started and stopped (it exceeds the 10-minute tool limit), so other pages' advisory count is not re-measured. `.oli-button` is also used by `omega-living-intelligence.js` on other pages; not rendered there. `omega-registry.py --check` refuses to run in this shallow clone, so census drift is unchecked. The grey `.oli-button` backdrop is unexplained; the explicit background makes it moot but its source was not found.
