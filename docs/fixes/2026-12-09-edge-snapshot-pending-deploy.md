### Edge snapshot: content-ingest recorded as PENDING_DEPLOY (2026-12-09)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

`content-ingest` source changed (PR #1736) after the 2026-12-08T20:53Z provider capture, turning `Source vs live Edge Function reconciliation` and 3 tests red on `main`. The provider could not be queried (Supabase connector sees only the non-canonical project), so parity was not claimed. The reconciliation workflow's own comment defines PENDING_DEPLOY as "a truthful non-live state", so the snapshot now records it: blob SHAs track the new source, `version`/`live_sha256` keep describing the provider's build, `source_parity=SOURCE_AHEAD_OF_PROVIDER`, plus a `pending_note`. Tests that hard-coded "22 DEPLOYED" now count DEPLOYED + PENDING_DEPLOY = 22 and assert pending rows carry a note; `FUNCTION_GO_LIVE.md` says 21 of 22 are source-matched.

Measured: `supabase-edge-runtime-reconciliation.py` PASS (deployed=21 pending_deploy=1); `python3 -m unittest discover -s scripts/tests`: 2724 run, the one failure was my own doc wording, fixed and re-run green on the two affected modules.

Follow-up: once `content-ingest` is confirmed redeployed, re-capture from the provider and flip it to DEPLOYED. `production-migration-gate` (20261208204900 unapplied) is unchanged.
