# Sky: a first minute for a new member

**Why:** on 2026-12-23 production had 9 profiles and 0 rows in `member_goals`, `member_daily_entries` and
`member_profile_items`. A new member met every control at once.

**Change:** while every entry is from today, `omega-life-sky.js` asks one thing at a time (mood, one goal, one concern), then
reads the three back with one next step. It is a recap, not analysis, and nothing goes to an AI. Skippable. No new table,
page or flag; shown only when the three life flags are on. `omega-tour.js` no longer auto-starts over it: in the headless
run its overlay intercepted the dashboard's first tap.

**Evidence:** headless Chromium with an in-memory stub (not production RLS), `dashboard.html` at 1366 and `mylife.html` at
390: all three steps and the reading, no page errors, no horizontal overflow. `scripts/tests/test_life_sky_first.py`.

**After review on #1822:** the tour now waits until the Sky reports `data-ready` (checked with a 7s flag delay on the
dashboard: no tour over the guide); skip/close is remembered per account id; the guide's strings are in `T_EN` and all six
packs (Arabic render checked). The rest of the Sky is still English only.
