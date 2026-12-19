### Today hero compacted so the six doors fit the first screen (2026-12-19)

**Why.** On a 1440×900 laptop the Calm Today view put the greeting hero at 372px tall (`.oeh-hero` 40px padding, `min-height` 34vh, and a 290px lion mount that `omega-sculpture.js:3174` forces via `data-sculpt-height`), so the search pill sat at y=792 and the door row at y=854–1019, below the fold. Measured headless (`fold.js`, 1440×900): `doors.top=854, h=165`. A member saw a greeting and a prompt, but not where to go.

**Fix.** `css/omega-calm.css`: hero `min-height` clamp(170,20vh,210), padding clamp(14,1.8vw,20), title clamp(28,3.6vw,44), `.oeh-sub` max-width 34ch→52ch (one line instead of two), `.oeh` bottom margin 18→12, `.oeh-art{min-height:0}` in Calm Today. `dashboard.html:378`: `data-sculpt-height` 290px→210px (the attribute is the module's own contract). No new files, no new JS.

**Verified.** Same script after the change, 1440×900: hero 372→252px, ask pill y=672, doors y=734–899 (bottom 899 ≤ 900). 1280×720: doors y=733–898 (still below the 720 fold; goal is the 900px laptop only). Phone 390×844: hero 661→551px, layout intact (screenshot read), no horizontal overflow. Screenshots read for desktop and phone. `node scripts/verify-runtime.js`: PASS (18 pages). `audit.py`: 0 critical / 8 warnings (baseline). `omega-registry.py --check`: matches.

**Not done / not verified.** The doors clear the fold by 1px at 900px, so a browser with a taller toolbar will cut the row's bottom edge; the mood prompt above the hero (~126px) was left alone and is the next 100px to win. Phone still shows the doors well below the first screen. Lion framing at 210px was judged by eye in one render only; no pixel diff or noise-floor measurement. Not run: `ci-local.sh` end to end after this change.
