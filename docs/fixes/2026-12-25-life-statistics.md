# Life hub: statistics from the daily log

**Date:** 2026-12-25.

## Found, live (project ydqhzvvoyufiiqvzcjns)
`life_core_enabled` true; `life_entries` has four own-row policies and grants; an owner-role insert succeeded inside a
rolled-back transaction; **0 rows**. The full tracker pages save to this browser only, so their entries never reach the table
unless imported.

## Added
- `omega-life-stats.js` under the log on `life.html`: weekly figure, change against the week before, 30-day figure, days
  logged, and mood compared across sleep, training and water. No query, no write, no AI. Minimums: 3 days for an average,
  5 on each side for a pattern. Under half a mood point reads "about the same". Test: `scripts/tests/test_life_stats.py`.
- The log now loads 90 days (was 14), newest first and in pages of 1000, so a long history cannot cut off today.
- A count of tracker entries saved only in this browser, with the existing Import button.

## Not changed
The trackers still write to the browser only. Making them save to the account is a separate change.

## Checked
Headless Chromium, stubbed Supabase, phone and desktop, with and without rows: no page error, no sideways overflow.
Not checked: production, a real member's data.

## Also fixed
The offline banner carries `role="alert"`, so the toast rule gave it a bottom offset and it covered 765 of 844 px on a
phone. `omega-pwa.js` now sets `bottom:auto;max-width:none`.
