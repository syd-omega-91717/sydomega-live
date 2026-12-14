### Council scene click check raced the turning coins (2026-12-14)

**Why.** `test_council_scene` failed twice on GitHub with `{"hovered":"Warden","went":null}` (PR #1750 and PR #1753 head `56e1d85`) and passed on `56ab715` and 14/14 locally. `scripts/verify-council-scene.js` confirms a hovered coin, waits, then clicks the same coordinates; the coins keep turning, so a click can land on empty space, and the loop stopped after that single miss.

**Fix.** After a confirmed-hover click that does not navigate, keep scanning (at most 6 misses). A click on a confirmed coin must still travel to that executor's own page, so a genuinely dead door still fails.

**Verified.** `python3 -m unittest scripts.tests.test_council_scene` three runs locally: `Ran 14 tests ... OK` each (55s, 55s, 47s). `node --check` passes.

**Not done / not verified.** The race is intermittent, so local passes do not prove it is gone; the PR's `Core Chromium browser regressions (HiDPI isolated)` re-run on the new head is the evidence. No local run reproduced the failure, so the cause is inferred from the code and the `went:null` signature, not observed.
