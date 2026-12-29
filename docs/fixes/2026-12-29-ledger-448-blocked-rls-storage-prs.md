### Stale migration ledger snapshot failed two already-applied migration PRs (2026-12-29)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

- Symptom: #1866 and #1867 failed `MIGRATION_REPLAY_CONTRACT` (`extra=['20261228230813']` / `['20261228231501']`, `remote_count=448`).
- Cause: both versions were already in `supabase_migrations.schema_migrations` (read 2026-12-29: 450 rows, latest `20261228231501`); `supabase/remote-migrations.json` still held 448.
- Fix: appended the two ledger rows; updated the tests that pin the count and latest version.
- Not verified: the policies and bucket limits those migrations create were not probed live.
