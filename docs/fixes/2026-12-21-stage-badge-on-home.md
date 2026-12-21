### Stage badge: the home names the member's stage (N238 slice) (2026-12-21)

**Why.** The home's ascension panel said "No stage progress is measured for you yet, so none is drawn", while `ascension.html` already names a stage from the same authority score (its `STAGES` table, applied at `ascension.html:207`). The 12 canon gates and their names are in `omega-canon.json` (`authority.gates`, `authority.gate_names`) and `OmegaCharacterCard` already computed gates passed, so the claim was stale and the member's own stage was one step from data the page already held. N238 asks for a stage promotion to award a badge and a certificate; only the badge-of-stage reading is built here.

**Fix.**
- `omega-character-card.js:138` adds a pure `stageOf(gates, canon)` (exported on `OmegaCharacterCard`): stage = gates passed + 1, held at 9, named by `canon.authority.gate_names`. Null when authority is not recorded, so a stage is never shown for a score that was not.
- `omega-ecosystem-home.js:305` `renderAscension` shows `STAGE n OF 9 · NAME` (text node, `data-oeh-stage`) above the gates line; without a stage it says "No stage is shown until all three axes are recorded."
- `omega-character-card.js:353`: the tree note on `character.html` now says no stage is marked on the tree (its old wording, "no stage is measured for you", would have contradicted the home); `scripts/tests/test_one_entity_sense.py:57` follows.
- `scripts/tests/test_stage_badge.py` (9 tests): the card's own `gatesPassed`/`stageOf`, extracted verbatim, are run in node against every boundary of `ascension.html`'s hand-typed `STAGES` table (name and number agree at each min, at min+0.0001 and just under), the stage names are the canon's first nine gate names, the apex holds at 9 of 9, no authority gives no stage, the home keeps no stage table, and neither module names the certificate RPC.
- `scripts/blueprint-truth-map.py`: N238 PROPOSED to PARTIAL with the evidence above; `docs/IDEA_INTAKE.md`: one new PROPOSED line (distance to the next gate).

**Verified.**
- `python3 -m unittest` on `test_stage_badge`, `test_one_entity_sense`, `test_ecosystem_home`, `test_character_card`: 58 tests OK.
- 5 planted faults each fail a test: stage off by one, no cap at 9, a stage returned with no authority, a hand-typed stage in the home, the old "none is measured" sentence restored.
- Headless Chromium, `dashboard.html`, harness stub profile: axes 3/3/3 gives "STAGE 3 OF 9 · SCHOLAR" with "2 OF 12 GATES PASSED"; axes 8/8/8 gives stage 9 HERALD at 10 gates; owner gives stage 9 at 12 of 12; an empty `axis_c` gives no stage line and the unknown-gates sentence. Visible and without horizontal overflow at 1280 and 390 px, 0 page errors.
- The panel is hidden by Calm mode (`css/omega-calm.css:33`) until "Show more on this page" is pressed, so the stage line is behind that control by the owner's design; measured visible only after pressing it.

**Not done / not verified.** The promotion trigger, the honors.html badge award and the certificate via `private.omega_issue_certificate` are not built (owner-only RPC, needs the owner's decision). Tier mapping beyond "Stage 1-3: Bronze Signet" is not in the blueprint text, so none is invented. `ascension.html` still carries its own `STAGES` copy (pinned equal by the test, not yet consolidated). English-only copy. Not seen on the deployed site.
