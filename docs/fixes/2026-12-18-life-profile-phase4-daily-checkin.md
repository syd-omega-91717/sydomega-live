# Life profile phase 4: daily check-in, dormant

**Request (owner):** "We should build all phases" (advisor, daily check-in, family/contacts/friends/money). Sequenced by dependency
and risk, not by the order listed: the check-in first (same proven pattern, no third-party data), then people, then money, and the
AI advisor last so it can be designed over every section it may read. Each is its own PR.

**Added:** table `member_daily_entries` (one row per member per day: optional mood and energy 1-5, win, struggle, plan), flag
`life_profile_daily_enabled` = false, four own-row policies (INSERT/UPDATE need the flag; SELECT/DELETE do not), column grants
excluding `user_id`/`id`/`created_at`, unique `(user_id, entry_date)`. UI: a "Daily check-in" section inside `mylife.html`
(`omega-mylife-daily.js`, CSP-clean, no new page so no new navigation or page-contract surface), only the form behind the flag
gate, own export and erase always reachable. The overview (`omega-mylife-overview.js`) gains check-in lines: days checked in
of the last 7, a streak, and an average mood only with 3+ rated days in the window. If the check-in read fails, the rest of the
overview still renders.

**Design choice:** a day is saved by reading it, then inserting or updating by id, not by upsert. An upsert needs a matching
unique index and a payload that carries the conflict key (§8.1 class 7, five past bugs). A second tab *inserting* the same day
collides on the unique index (23505). A second tab *updating* a day it loaded earlier was a real lost-update: Codex P1 on this PR
found the update wrote the whole stale form unconditionally and still said "Saved.". Fixed in a follow-up commit: the update
matches the loaded `updated_at` (`.eq('updated_at', ...)`), so if another tab or device changed the row, zero rows match and the
page refuses with the member's text kept in the form. Verified: the JSON timestamp PostgREST returns round-trips exactly at
microsecond precision in an `updated_at =` predicate (local Postgres 16), a stale value matches 0 rows, and in headless Chromium
the stale save leaves the other tab's text in the store and the typed text in the form.

**Checked (local Postgres 16 stub, real RLS via `SET LOCAL ROLE authenticated`):** flag off blocks writes; flag on lets a member
insert their own day; a spoofed or reassigned `user_id` is refused; another member sees 0 rows and changes 0 rows; mood 9 and a
501-char win are rejected by CHECK; a duplicate day is rejected (23505) while another member can use the same date; anon denied;
with the flag off update is blocked while select and erasure still work. Headless Chromium on a fake client: flag off shows the
notice with export and erase visible; flag on save, update, edit, delete, export, erase all work; an HTML payload renders as text;
a forced write failure shows an error and stores nothing; 0 page errors. `compute()` run in Node for the new lines.

**Applied to production (2026-12-18, after the owner approved that exact call):** ledger version `20261218121156`, so the file was
renamed to match and `remote-migrations.json` records it; `pending-migrations.json` is empty again and the pending-boundary tests
are back to their original "nothing pending" form with the new latest version. Read back live: flag `life_profile_daily_enabled`
= false; RLS on; four own-row policies; `anon` no privilege; `authenticated` cannot insert or update `user_id`; 0 rows. Not tested
live: the flag-on path and cross-member isolation with real rows (none written).

**Honest limits:** mood and energy are self-ratings, not health data, but the free-text fields can touch on wellbeing; the page
says so and nothing is sent to an AI or readable by the owner. Counsel should see that before the flag flips. The average mood is
a bare mean of at most 7 integers, not a trend claim. Not tested live: the flag-on path and cross-member isolation with real rows.
