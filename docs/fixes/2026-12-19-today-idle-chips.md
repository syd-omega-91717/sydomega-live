### Today: unused modules become chips; few tiles stop stretching (2026-12-19)

**Why.** In a 1440×900 render of `dashboard.html` a new member's TODAY block was nine dashed tiles each reading START
over a label (~110px of repeated word). Rendering with one module started (`omega_water_log` set) exposed a second
fault: the lone WATER tile stretched across the whole 1290px row (`auto-fit` + `1fr`, from PR #1787's fill-the-row change).

**Fix.** `omega-today.js` `render()` draws a tile only for modules the member has used. The rest are one dashed chip
each in a row labelled PICK ONE TO BEGIN (nothing started) or NOT STARTED YET. Chips keep the `data-omega-today-tile`
hook and the "not started, open to begin" aria-label, are 44px+ tall and 12px text. With ≤3 started tiles the grid
caps tracks at 200px (`.otd-few`); more tiles still fill the row. No grid is drawn when nothing is started.

**Verified.** Renders: 1440×900 no data (nine chips in one row, no START tiles), 1440×900 with water logged (200px
tile, eight chips), 390×844 (nine chips wrap inside the viewport, scrollWidth 390); 0 page errors each.
`python3 -m unittest scripts.tests.test_today_idle_chips` 5 tests.

**Not done / not verified.** The 4–9 started-tiles case still uses the old fill-the-row grid and was not re-rendered.
`verify-runtime.js` was not run for this change.
