# Life profile phase 1: private Goals & Dreams, dormant

**Request (owner, "Go with defaults"):** start the member life profile with the first section, Goals and Dreams;
other people stored as first name plus a relationship label (later phases, none here); AI opt-in per section
(Phase 1 sends nothing to any AI); everything dormant behind a flag until the owner flips it.

**Added:** `dreams.html` + `omega-dreams.js` (no inline script, CSP-clean), a `nav.js` entry under Identity,
`supabase/migrations/20261217222340_member_goals_dormant.sql` (table `member_goals`, flag
`platform_settings.life_profile_enabled` = false), and the decision record `docs/life-profile/PLAN.md`
(`Status: AWAITING-HUMAN-REVIEW`; no Codex reviewer could be invoked in-session).

**Design facts that matter:**
- RLS is `user_id = auth.uid()` on all four policies. INSERT and UPDATE additionally require
  `get_platform_flag('life_profile_enabled')`. SELECT and DELETE stay open with the flag off, so erasure always works.
- **No owner or admin read policy, on purpose.** This departs from the repo's usual `is_platform_owner()` pattern. The
  owner can reverse it, but it should be a decision, not a default.
- Column grants exclude `user_id`, `id`, `created_at`: ownership cannot be spoofed or reassigned.
- Every write in the page checks `.error` and an empty result before reporting success; DOM built with
  `createElement`/`textContent` only.
- No statistics and no cross-user aggregates (about 9 accounts, 4 approved: there is no population to compute from).

**Verified:** RLS exercised in a throwaway local Postgres 16 with stubbed `auth.uid()`, `platform_settings` and
`get_platform_flag` (11 cases: flag off blocks writes, spoofed `user_id` refused, other members see 0 rows, cross-member
update/delete affect 0 rows, bad `kind` and 141-char title rejected, erasure works with flag off, migration idempotent).
Page exercised in headless Chromium against an in-memory fake client (add, done, export, erase-all, XSS payload rendered
as text, forced write failure shows an error and adds nothing).

**NOT verified:** the migration has never run against the real Supabase project; the stub is not the real schema.
Merging to `main` applies it (about a minute). It is registered in `supabase/pending-migrations.json` as
`PENDING_REVIEW`, so `migration-drift.py` strict mode and the release gate report BLOCKED until the owner applies it and
records provider evidence in `remote-migrations.json`. Two tests that hard-coded "nothing is pending" were changed to
expect exactly this one pending migration; they still assert the strict mode blocks.

**Gate registrations this needed:** omega-morph head block, archetype (`identity`), page core, panel eligibility
(`excluded-pending-review`), erasure policy (`delete`, `reviewed:false`), regenerated page contracts and registry.

## Follow-up: Codex P1 on 21c4e8d (verified, fixed)

The flag gate wrapped the whole page, so with `life_profile_enabled` off a member could not reach export or erase,
although the DELETE policy is deliberately open then. Correct. The gate now wraps only the add form; the list, export and
erase sit outside it. Measured with the flag off: export and erase visible, form hidden, dormancy notice shown, 0 page
errors. The status message moved out of the form so it still shows when the form is hidden.

## Applied to production (2026-12-17, at the owner's instruction)

Applied with `apply_migration` to the canonical project; the live ledger recorded it as `20261217222340`, so the file was
renamed to match (a version mismatch would make the merge integration or the replay gate see an unapplied file). Read back
live: flag `life_profile_enabled` = false; RLS on; four own-row policies; `anon` has no privilege; `authenticated` cannot
insert or update `user_id`. A rolled-back probe as an impersonated authenticated user was refused with `42501` while the
flag is false and saw 0 rows. Not tested live: the flag-on path (it stays false), and cross-member isolation with real
rows (no test rows were written). `pending-migrations.json` is empty again and the two pending-boundary tests are back to
their original "nothing pending" form with the new latest version.
