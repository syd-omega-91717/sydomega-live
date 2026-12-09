### Edge snapshot: read-only provider capture workflow (2026-12-10)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

The `content-ingest` snapshot could not be re-captured from an agent session: the connector kept resolving only `nvgedlxlkdzvcelimbvq` (2 functions, v3 — a different project from the 22-function production `ydqhzvvoyufiiqvzcjns`) and refused the real ref.

Decision: stop depending on any one session's connector. Added `supabase-edge-capture.yml` (manual, main-only, `supabase-production` environment, read-only: Management API GET + `supabase functions download`) and `scripts/supabase-edge-capture.py`, which compares every bound file to the provider copy by git blob SHA and uploads a PROPOSED snapshot as an artifact. DEPLOYED is recorded only for byte-identical files; a missing or differing provider file keeps PENDING_DEPLOY.

Measured offline (no network): `test_supabase_edge_capture` 6/6 (identical → DEPLOYED, differing → PENDING, missing dependency → UNVERIFIED not parity, absent/unclassified provider function → problem, input snapshot never mutated). `workflow-contract-lint`, `workflow-contract`, `ci-parity-contract` pass.

NOT verified: the workflow itself has not run (needs the owner to dispatch and approve it on main), and the CLI's `--use-api` download layout for `_shared` files is untested — if absent, those files report UNVERIFIED and the function stays PENDING_DEPLOY (fails safe).

To land the capture: dispatch "Supabase Edge Capture" on main, review the `edge-snapshot-proposed` artifact, copy it to `docs/runtime/supabase-edge-functions-live.json`, update the `captured_at`/commit strings in `docs/legal/FUNCTION_GO_LIVE.md`, run the snapshot tests.
