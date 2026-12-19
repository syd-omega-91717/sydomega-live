### Today drops its empty progress ring (2026-12-19)

**Why.** With no ritual started, `render()` in `omega-today.js` still drew the 54px progress ring with a lone "—" inside (`rb.textContent = started.length ? done/started : '—'`). Directly under the Readiness header, which was already fixed for the same reason (renderReadiness, "a lone dash in a big numeral reads as a broken widget"), it left two competing headers and a dead dial. Screenshot read at 1440×900.

**Fix.** `omega-today.js`: append the ring only when `started.length > 0`; the TODAY title and the reminder link stay. The ring element and its `aria-label` are still built, so nothing else changes. `otd-ring` is referenced nowhere else (grep over js/py/html/css).

**Verified.** Headless render 1440×900, empty member: ring gone, "TODAY" title left-aligned above the tiles, tiles and reminder link unchanged. `verify-runtime.js` PASS (18 pages), `audit.py` 0 critical / 8 warnings, `silent-failure-detector.py` OK, `omega-registry.py --check` matches.

**Not done / not verified.** I did not render the started state (ring with "2/3"), only read the code: the append condition is the same `started.length` that already drove the "—" branch. Phone not rendered. The Readiness block still sits directly above this header, so two section headings (READINESS, TODAY) stack; merging them needs a layout decision.
