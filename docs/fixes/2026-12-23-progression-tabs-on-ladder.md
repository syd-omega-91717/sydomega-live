# Progression pages opened as tabs of the Ladder

**Decision.** Owner, 2026-12-23: merge the progression group into one Ladder page with tabs. Replaces the
2026-10-19 decision that listed Grades, Levels, Phases and Ascension beside the Ladder.

**Change.** `ladder.html` mounts 20 of the other 21 `ladder` core pages as grouped tabs (DESIGNS, HONORS, QUESTS,
MASTERY) through `omega-panels.js`; `standing-dashboard.html` is a redirect stub and has no tab. The menu rewrites
those entries to `/ladder.html#<key>` at render time (`nav.js` LADDER_TABS; `scripts/tests/test_ladder_tabs.py`).

**Not done.** No file was deleted or redirected: the tabs load the same files, so the page count on disk is unchanged
and old URLs still open the standalone page.

**Defects found while testing, fixed in `omega-panels.js`.** A second open of Levels, Ascend or Achieve showed a
partial or "loading" view (run-once guards, scripts loaded once); a hosted page repeated `id="main-content"`; a hosted
page's inner tab replaced the tool's fragment.

**Evidence.** Headless Chromium, Supabase stubbed: 20 tabs opened at 1280 and 390px with no page error, no sideways
overflow and no duplicate id; second open matches the first. Inner tabs were clicked, not every control. Saving data
from inside a tab was not tested.
