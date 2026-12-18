# Life profile phase 2: private My Life (work, interests, concerns, needs), dormant

**Request (owner):** "Continue and start with heavy work", after Phase 1 (Goals & Dreams, PR #1777) merged.

**Scope chosen, and why:** the three unblocked self-only sections plus "needs", on one table. Family, contacts, friends and
money are not touched: `docs/COUNSEL_BRIEF.md` blocks family and money until counsel answers in writing, and other people's
details are third-party data. Decision record: the Phase 2 addendum in `docs/life-profile/PLAN.md`
(`Status: AWAITING-HUMAN-REVIEW`).

**Added:** `mylife.html` + `omega-mylife.js` (CSP-clean), a `nav.js` entry under Identity, migration
`supabase/migrations/20261218092600_member_profile_items_dormant.sql` (table `member_profile_items`, flag
`life_profile_items_enabled` = false), registrations the repo's gates require (archetype, page core, world district, panel
eligibility, erasure policy, regenerated contracts, README/index page counts).

**Applied to production (2026-12-18, after the owner approved that exact call):** the first two apply attempts were refused by the
permission classifier; the third ran once the owner approved it. The live ledger recorded it as `20261218092600`, so the file
was renamed to match and `remote-migrations.json` records it; `pending-migrations.json` is empty again and the pending-boundary
tests are back to their original "nothing pending" form with the new latest version. Read back live: flag
`life_profile_items_enabled` = false; RLS on; four own-row policies; `anon` no privilege; `authenticated` cannot insert or update
`user_id`; 0 rows. A rolled-back probe as an impersonated authenticated user was refused with `42501` and saw 0 rows. Not tested
live: the flag-on path and cross-member isolation with real rows (none written).

**Carried over from Phase 1:** flag gate wraps only the add form (export and erase always reachable); no owner read policy;
every write checks `.error`; DOM by `textContent`.

**Honest limit:** a concern is free text. The page tells members to write about themselves and to leave out health records and
account numbers, but that is a notice, not a control. Counsel should say whether it is enough before the flag is flipped.
