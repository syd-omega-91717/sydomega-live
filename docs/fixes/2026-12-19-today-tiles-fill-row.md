### Today quick-start tiles stretch to fill the row (2026-12-19)

**Why.** `.otd-grid` used `repeat(auto-fill,minmax(118px,1fr))` (`omega-today.js:146`). With 9 tiles in a 1288px column, auto-fill reserved a 10th empty track, so the row stopped at x≈1274 and left a ragged ~130px hole on the right while every other block on the page runs to x=1404. Screenshot read at 1440×900.

**Fix.** `auto-fill` → `auto-fit`: empty tracks collapse and the real tiles share the width. One word.

**Verified.** Headless render 1440×900: nine tiles now end at x=1404, aligned with the intent box below; tile text intact, "TRAINING · 7D" still wraps to three lines as before. `verify-runtime.js` PASS (18 pages), `audit.py` 0 critical / 8 warnings, `omega-registry.py --check` matches.

**Not done / not verified.** With few tiles (1–2) auto-fit makes each very wide; the member in the harness always has 9. Not measured on phone or at other widths. The readiness block above (a lone "–" ring with its own heading) still reads as two competing headers; left alone.
