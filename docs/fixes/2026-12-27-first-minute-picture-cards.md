### Picture cards answer the goal and concern steps of the Sky's first minute (2026-12-27)

**Why.** Steps 2 and 3 of the first minute required typing. On 2026-12-27 production held 0 rows in `member_goals`,
`member_profile_items` and `member_daily_entries`. Whether typing is the cause is not known: there were 2 sign-ins in the
preceding 30 days.

**Fix.** `omega-life-sky.js` shows eight life-area cards (art from `assets/nav`) on the goal and concern steps. One tap saves
the area's name through the same `put()` as typing. The box stays for anything else and is no longer auto-focused, so a
phone keyboard does not cover the cards. No new table, column, flag or AI use. Eight keys added to `T_EN` and six packs.

**Verified.** Headless Chromium with in-memory tables (not production RLS): `dashboard.html` at 390 and 1366 (and 390 in
Arabic), `mylife.html` at 360. A forced insert error leaves the step where it was with nothing saved; a double tap saves
one row; mood, goal card, concern card reach "Your first reading"; no page errors, no horizontal overflow.

**Not done / not verified.** Not on a real phone or the live project. Translations are not reviewed by a native speaker.
