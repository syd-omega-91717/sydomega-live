### Home: tab strip folds on Today, Calm switch moves to the bottom (2026-12-25)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Why.** The owner asked for a simpler, more visual platform. On Home, a six-tab strip and the Calm switch sat above "Your Sky".
**Changed.** Calm view only (`css/omega-calm.css`, `omega-calm-home.js`): on the Today tab the strip shows just "More views",
and the Calm switch sits beside "Show more" at the bottom. No tab, link or panel is removed.
**Verified.** Stubbed Supabase, headless Chromium, 1280 and 390 (touch), Calm on and off: More views shows all six tabs,
choosing Overview and returning to Today works, no page error, no sideways overflow; with Calm off all six tabs show as before.
On the phone the Sky starts about 55px higher. `python3 -m unittest discover -s scripts/tests`: 2841 OK, 15 skipped.
`verify-runtime.js --pages dashboard.html`: PASS.
**Not verified.** Production, and whether members find "More views".
**Measured live (counts only).** 9 accounts, 4 approved, 2 signed in within 30 days; 0 rows in `life_entries`,
`member_goals`, `family_nodes`, `habit_logs`, `health_logs` and the personal-context tables.
