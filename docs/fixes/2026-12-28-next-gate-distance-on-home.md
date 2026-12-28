### I21: the home shows the distance to the member's next gate (2026-12-28)

**Why.** Last week's stage badge made the home's ascension panel say which stage a member is in and how many gates are passed, but not how far the next gate is, though the canon holds every threshold (`omega-canon.json` `authority.gates`) and `OmegaCharacterCard.authorityOf` already computes the member's authority. The distance is one subtraction of two recorded numbers; no new data.

**Fix.**
- `omega-character-card.js:148` adds a pure `nextGate(authority, canon)` (exported on `OmegaCharacterCard`): the first canon gate above the authority, its number out of the gate count, its threshold, the gap, and the stage crossing it begins (the canon's own gate name; none past stage 9). Null when authority is not recorded or all 12 gates are passed.
- `omega-ecosystem-home.js:312` `renderAscension` draws one text line, `NEXT GATE n OF 12 AT x · gap TO GO · BEGINS STAGE m NAME` (`data-oeh-next-gate`), between the gates line and the stage note. No countdown, streak language, colour change, animation or notification. A gap under 0.01 reads "LESS THAN 0.01" instead of "0.00".
- `scripts/tests/test_next_gate.py` (6 tests): the card's own `nextGate`, extracted verbatim, run in node against every canon gate (just under, exactly on), zero authority, the apex, no authority, the stage name from the canon, no tenth stage, and the home reading the card with no hand-typed gate or stage name and no `innerHTML`.
- `scripts/tests/test_ecosystem_home.py`: the "no figure is invented" guard allowed exactly one `toFixed` (the authority figure). It now allows three, each named: the authority figure, and the gap and threshold of the next gate. Any other formatted number still fails it.
- `docs/IDEA_INTAKE.md`: I21 PROPOSED to SHIPPED with the evidence above; one new PROPOSED line (a member switch to hide progress lines).

**Verified.**
- `python3 -m unittest` on `test_next_gate`, `test_stage_badge`, `test_one_entity_sense`, `test_ecosystem_home`, `test_character_card`: 64 tests OK.
- 3 planted faults each fail `test_next_gate`: `<` changed to `<=` at a boundary, gap reversed, the stage cap at 9 removed.
- Headless Chromium, `dashboard.html`, harness stub profile: axes 3/3/3 gives "NEXT GATE 3 OF 12 AT 6.96 · 1.60 TO GO · BEGINS STAGE 4 KEEPER" (checked by hand: authority 5.357, gate 6.9592); axes 8/8/8 gives "NEXT GATE 11 OF 12 AT 25.52 · 2.19 TO GO" (authority 23.33); the owner (12 of 12) and an empty `axis_c` show no line. Visible and without horizontal overflow at 1280 and 390 px, 0 page errors.
- The panel is hidden by Calm mode (`css/omega-calm.css:33`) until "Show more on this page" is pressed, so the line is behind that control by the owner's design.

**Not done / not verified.** Whether progress toward a gate should appear at all, or leave the Show-more panel, is the owner's call and is recorded in `docs/IDEA_INTAKE.md`. English-only copy. Not seen on the deployed site.
