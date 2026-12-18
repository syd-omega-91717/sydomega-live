# Life profile phase 2: private My Life (work, interests, concerns, needs), dormant

**Request (owner):** "Continue and start with heavy work", after Phase 1 (Goals & Dreams, PR #1777) merged.

**Scope chosen, and why:** the three unblocked self-only sections plus "needs", on one table. Family, contacts, friends and
money are not touched: `docs/COUNSEL_BRIEF.md` blocks family and money until counsel answers in writing, and other people's
details are third-party data. Decision record: the Phase 2 addendum in `docs/life-profile/PLAN.md`
(`Status: AWAITING-HUMAN-REVIEW`).

**Added:** `mylife.html` + `omega-mylife.js` (CSP-clean), a `nav.js` entry under Identity, migration
`supabase/migrations/20261218090000_member_profile_items_dormant.sql` (table `member_profile_items`, flag
`life_profile_items_enabled` = false), registrations the repo's gates require (archetype, page core, world district, panel
eligibility, erasure policy, regenerated contracts, README/index page counts).

**Applied to production?** Registered `PENDING_REVIEW` in `supabase/pending-migrations.json`, so `production-migration-gate`
reports BLOCKED until it is applied and recorded. The first apply attempt from the session was refused by the permission
classifier; see the PR for the current state. Nothing here claims it is applied until the ledger says so.

**Carried over from Phase 1:** flag gate wraps only the add form (export and erase always reachable); no owner read policy;
every write checks `.error`; DOM by `textContent`.

**Honest limit:** a concern is free text. The page tells members to write about themselves and to leave out health records and
account numbers, but that is a notice, not a control. Counsel should say whether it is enough before the flag is flipped.
