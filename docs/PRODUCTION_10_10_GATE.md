## Historical snapshot — 2026-12-02 (post-PR #1708)

**Evidence capture commit:** `11b17e1cd2871acc7f3a81fbc977613b794048af`  
**Canonical production host:** Cloudflare Pages  
**Snapshot boundary:** captured after PR #1708 merged; the current `main` SHA and both production release manifests match `11b17e1cd2871acc7f3a81fbc977613b794048af`, verified by Cloudflare run #428.  
## Current evidence snapshot — 2026-12-03 (post-PR #1719)

**Evidence capture commit (main after PR #1719):** `d685d83bd493b39b737fa4684f938b720a72d1b7`  
**Canonical production host:** Cloudflare Pages  
**Snapshot boundary:** captured from main after PR #1719. The production smoke client now retries only transient HTTP statuses (408, 425, 429, 500, 502, 503, 504) for up to three attempts with 1s/2s backoff; persistent failures remain hard failures. Both production manifests matched this exact SHA, and Cloudflare's exact-SHA verifier passed. This gate-refresh PR is documentation-only and will advance main; its merge SHA must pass its own exact-SHA verifier.  
**Release decision:** **NOT 10/10 — RELEASE BLOCKED**. Exact production delivery is now verified for this SHA, but provider, identity, payments, storage, monitoring, governance and recovery gates remain open.

### Production release — VERIFIED

Cloudflare Production Release Verification [run #46968808901](https://github.com/syd-omega-91717/sydomega-live/actions/runs/46968808901) passed for the exact evidence capture commit above.

- `sydomega.com` release manifest SHA and `www.sydomega.com` release manifest SHA both equal `11b17e1cd2871acc7f3a81fbc977613b794048af`.
- Apex and www root routes returned HTTP 200.
- CSP and HSTS headers passed.
- **240/240** registered page identity checks passed.
- **419/419** same-origin references passed.
Cloudflare Production Release Verification [run #46984969483](https://github.com/syd-omega-91717/sydomega-live/actions/runs/46984969483) passed for the exact evidence capture commit above.

- `sydomega.com` release manifest SHA and `www.sydomega.com` release manifest SHA both equal `d685d83bd493b39b737fa4684f938b720a72d1b7`.
- Apex and www root routes returned HTTP 200.
- CSP and HSTS headers passed.
- **240/240** registered page identity checks passed.
- **407/407** same-origin references passed.
- **6/6** required global assets passed.
- No page, reference or required-global-asset failures were reported.

### Git LFS media — VERIFIED for one asset only

PR #1702 introduced the production integrity gate; the same exact-SHA gate passed again for the evidence capture commit above. The live showreel at `/assets/large/agents/agents-showreel.mp4` was streamed and hashed from both canonical hosts:

| Check | Apex | WWW |
|---|---|---|
| HTTP status | 200 | 200 |
| Content-Type | `video/mp4` | `video/mp4` |
| Bytes | 2,539,557 | 2,539,557 |
| SHA-256 | `4c01abf07ebd9ca05a11ee0fd5a272dd0a3a8cca46d3ffe7b638249212700036` | Exact match |

This proves delivery of the real MP4, not a text LFS pointer. It does **not** clear the separate human visual, source, licence, permission and territory review of the 532 repository media assets.

### CI state for the evidence capture commit

The checks for the evidence capture commit have passed for production surface verification, production smoke, secret detection, Supabase migration security audit, Supabase Edge Runtime Reconciliation, Supabase Runtime Contract, Production Contract, Omega Release Readiness, Workflow Contract, Runtime Contract, Omega Object Contract, Repository Integrity, Omega Intelligence Fabric, Cloudflare exact-SHA release verification, CI, CodeQL, Capability Evidence, Supply Chain/SBOM and Scorecards supply-chain security.

At the final refresh, **22 of 22** main-branch workflow runs for this evidence capture commit completed successfully. The 443-migration fresh replay passed from zero; post-replay inventory and migration security audit passed; the Stripe refund lifecycle static contract and ledger probe passed; all 54 module runtime adapter probes and family-access authorization/privacy probes passed; and the authenticated content-pipeline probe passed in explicitly **local-only** mode (auth, upload, registration, idempotency, path guard, JWT, owner download, expiry and audit). CI, CodeQL, Capability Evidence, Supply Chain/SBOM, production smoke/surface and Cloudflare exact-SHA/media verification also passed for this SHA. PR #1719 added bounded retries for transient edge errors while preserving hard failure for persistent 5xx responses. The exact-SHA run passed **240/240** registered pages and **407/407** same-origin references with no page or reference failures. The local-only content-pipeline probe is not evidence of a live member upload transaction.

### Blueprint source governance — refreshed 2026-12-02

PR #1708 is merged in the evidence capture commit. The deterministic source-to-disposition register now preserves 399 explicit `* N.` bullet occurrences (391 unique point numbers), all 8 duplicate point-number occurrences, and 14 appendix nodes: **413 governed rows**. The source has 608 numbers absent from its explicit 1–999 bullet inventory; these are not invented as requirements. Candidate `source_triage` is kept separate from the governed `ledger_status`. This register improves traceability and classification; it does not prove runtime implementation or provider readiness.
PR #1708 is merged in the preceding application commit; PR #1710 refreshed this gate with that evidence. The deterministic source-to-disposition register now preserves 399 explicit `* N.` bullet occurrences (391 unique point numbers), all 8 duplicate point-number occurrences, and 14 appendix nodes: **413 governed rows**. The source has 608 numbers absent from its explicit 1–999 bullet inventory; these are not invented as requirements. Candidate `source_triage` is kept separate from the governed `ledger_status`. This register improves traceability and classification; it does not prove runtime implementation or provider readiness.

### Hosting

- Cloudflare Pages is the verified canonical production host.
- The Vercel workflow validates the static artifact and checks Cloudflare production, but its log explicitly records `VERCEL_PROMOTION_POSTPONED=true` because Vercel credits are not renewed and production is Cloudflare Pages. No Vercel production promotion is claimed.
- Do not treat a successful Vercel validation job as evidence of a Vercel production deployment.

### Supabase live state — refreshed 2026-12-02

Project `ydqhzvvoyufiiqvzcjns` is `ACTIVE_HEALTHY`, PostgreSQL `17.6.1.164`.

| Measure | Live value |
|---|---:|
| Public base tables | 288 |
| Public base tables with RLS enabled | 288 |
| Public RLS policies | 436 |
| Public RLS-enabled tables without policies | 0 |
| Public-schema functions | 202 |
| Applied migration records | 443 |
| Latest migration | `20261126202613` |
| Active Edge Functions | 22 / 22 |

Security Advisor recheck: **1 warning** (`auth_leaked_password_protection`) and **3 informational** RLS-enabled/no-policy findings on internal schemas. The internal findings remain deny-by-default; do not add broad policies merely to clear the advisor.

### Identity and repository governance — BLOCKED

- Fresh aggregate query of `auth.mfa_factors`: **0 enrolled factors**. Owner MFA, AAL2 step-up and recovery remain UNVERIFIED.
- GitHub `main` branch metadata: `protected=false`; protection disabled; no required status checks. Green CI does not prevent direct pushes or unreviewed merges. The connected GitHub toolset has no branch-protection write action; owner/admin action is required.
- Historical project source materials contain **30 credential-shaped occurrences across 22 distinct candidate values**. These are not confirmed active credentials. No provider credentials were rotated or revoked in this work; owner/provider-side containment and audit evidence remain mandatory.

### AI and semantic memory — BLOCKED

- `omega_provider_registry`: 13 rows, all `UNCONFIGURED`.
- `ai_providers`: 6 metadata rows have `enabled=true`, but **0/6 have an endpoint configured**. The metadata flag is not proof of provider readiness.
- `ai_memory`: 16 rows, all `embedding_status=pending`; 0 ready.
- `omega_knowledge_documents`, `omega_knowledge_chunks`, and `omega_knowledge_embedding_jobs`: 0 rows.
- `autonomous_agents_enabled=false`.
- The shared model router remains fail-closed when no provider API key is resolved. No real model response, embedding or semantic-recall lifecycle is claimed.

### Payments and commerce — DORMANT

- `payments_enabled=false`.
- `stripe-webhook`: ACTIVE, version 27.
- `checkout`: present in repository source but absent from the live 22-function inventory; not deployed.
- No Stripe test-mode checkout, signed event, settlement, reconciliation, refund or entitlement lifecycle was evidenced.
- Keep real billing and financial side effects disabled pending checkout hardening, test-mode E2E, legal/finance review and explicit owner authorization.

### Storage, upload and content safety — PARTIAL

- `uploads`: private bucket, 50 MiB server-side limit, `allowed_mime_types=NULL`.
- `avatars`: public bucket with no bucket-level size limit or MIME allowlist.
- `content-ingest`: ACTIVE, version 14; verifies owner path, size, common byte signatures and SHA-256, but records scan `UNAVAILABLE`, review `PENDING_REVIEW`, and rights `UNVERIFIED`.
- `content-delivery`: ACTIVE, version 12; owner-authenticated private signed downloads with 15-minute expiry. No provider-backed malware verdict is available.
- Live counts: `storage_files=0`, `omega_creative_assets=0`, `omega_media_jobs=0`, `media_reservations=0`, `media_items` pending=36, `omega_knowledge_documents=0`, `omega_knowledge_chunks=0`.
- No malware scanner, quarantine verdict, complete rights clearance or production member upload/download/delete lifecycle is evidenced. Keep unreviewed uploads private and out of AI retrieval/publication.

### Monitoring and recovery — BLOCKED

Fresh read-only counts:

| Table | Rows |
|---|---:|
| `incidents` | 0 |
| `slo_metrics` | 0 |
| `system_health` | 0 |
| `system_incidents` | 0 |
| `client_errors` | 9,078 |
| `platform_events` | 9,467 |

Client errors and platform events do not establish uptime or SLO compliance. Independent synthetics, actionable alert delivery/acknowledgement, freshness-bounded SLI/SLO evidence, and a provider-level restore/rollback drill with measured RPO/RTO remain outstanding.

### Owner/admin priorities before 10/10

1. Rotate/revoke every confirmed or uncertain real credential from the historical project materials; audit provider use and record non-secret evidence.
2. Enroll and verify owner MFA, AAL2 step-up and recovery before enforcing owner-only access.
3. Run the protected Supabase Auth Security Configuration workflow, enable leaked-password protection, and re-read the Auth setting and Security Advisor.
4. Enable a GitHub `main` ruleset: PR-only changes, independent approval, required blocking checks, up-to-date branch, no force-push/deletion, administrator enforcement and documented break-glass.
5. Configure an owner-approved AI provider and embedding endpoint; test authentication, egress, groundedness, privacy, latency, cost and retrieval before marking inference LIVE.
6. Complete Stripe checkout hardening and a full test-mode checkout → signed webhook → idempotent settlement → ledger → entitlement → refund/reconciliation lifecycle; keep production payments disabled until legal/finance/owner approval.
7. Implement malware scanning/quarantine, safe extraction, MIME/signature policy across every upload path, KYC validation, rights review and cross-user/delete/expiry tests.
8. Review and evidence rights/provenance for all 532 media assets; the showreel proof is only one asset.
9. Establish independent monitoring, alert acknowledgement, backup/PITR and a measured restore/rollback drill.
10. Preserve exact-SHA production verification and keep this gate current after each release; do not let documentation snapshots substitute for provider-side closure.

**Release rule:** do not claim 10/10 while any required provider or owner gate remains blocked/unverified. A successful Cloudflare release proves deployment identity and tested public surfaces; it does not prove provider readiness, legal approval, financial settlement, safe uploads, operational SLOs or disaster recovery.

---

## Historical snapshot — 2026-12-02 (pre-PR #1697)

**Historical record only. Superseded by the current evidence snapshot above. Retained for traceability; do not treat these values as current.**

- **Audited main baseline:** `55763167d8c5a58ed885bd5a4f229cae64d39c02` (base commit for the corrective CI/reconciliation work described in this 2026-12-02 update).
- **Production parity:** the latest exact Cloudflare Pages release proof recorded in the prior gate is `058fbbcc5e57c4cdaaa02cfad215061ca63001bb` on both canonical domains. There is no evidence in this audit that the audited main baseline `55763167d8c5a58ed885bd5a4f229cae64d39c02` has been deployed and verified on both domains. Treat the production release as **NOT PARITY-VERIFIED** until a fresh exact-SHA manifest and independent HTTP smoke evidence are captured.
- **Hosting:** Cloudflare Pages remains the documented canonical production host. Vercel promotion remains blocked by the previously recorded team/account restriction; no billing or plan change is authorized by this work.
- **Supabase evidence age:** the latest provider inventory recorded in the prior gate is dated 2026-11-30, not freshly re-queried in this repository audit. It recorded 22 ACTIVE Edge Functions; 13 provider-registry rows all UNCONFIGURED with `auth_verified=false`; private `uploads` with a 50 MiB limit but no bucket MIME allowlist; public `avatars` without a bucket-level size/MIME allowlist; zero Storage objects; and 36 media catalog rows with zero PUBLISHED. These remain **last-recorded observations**, not a claim of live state on 2026-12-02.
- **Member state:** the last recorded inventory found 9 active mission definitions and 9 task definitions, but no persisted member mission-state/task rows. Do not fabricate member progression.
- **Monitoring:** the last recorded inventory found zero persisted incidents, SLO metrics, system-health rows, and system incidents. Historical client/platform event counts do not establish uptime or healthy operations.

### Newly merged repository evidence since the previous gate snapshot

| Workstream | Merged change | What it establishes — and what it does not |
|---|---|---|
| Production SLO artifact collection | PR #1690, merge `d402f42e986cfe2f351776dd48f66630d21ee196` | Adds a local, read-only collector that checks artifact workflow/run/commit metadata before evaluation. This is source automation; it is not proof that a fresh collection ran, that artifacts are authentic cryptographic attestations, or that production is healthy. |
| Secret-name coverage in CI | PR #1691, merge `3387acc4da8ce7899a3765e38e8b447b07408039` | Adds CI execution of a static source/checker declaration audit. It inventories names only; it does not read, validate, rotate, or prove the availability of secret values. Preserve any reported uncovered names and dynamic secret families as blockers until the exact CI output and owner/provider verification close them. |
| SLO freshness aggregation | PR #1692, merge `3c7adf90830f7538d32f9b8d3ef7a3f5aa461b70` | Adds evidence provenance/freshness metadata validation, a 12-hour default freshness ceiling, explicit legacy-artifact fallback labeling, and a minimum of 20 observations before percentile reporting. This improves evidence quality; it does not create missing samples or prove continuous uptime. |
| SLI evidence validation | PR #1693, merge `54ad351f00f9b3ceed83b65d98355a3ce796b3e9` | The merged evaluator patch contains duplicate/partial function bodies and fails Python compilation in the CI run associated with PR #1694. Its SLI extension is **not accepted as delivered**. The corrective branch restores the previous evaluator baseline and adds focused provenance/contract validation; expanded SLI aggregation must be rebuilt and pass tests before it is counted. |

### CI failures observed on the corrective baseline

The PR #1694 workflow runs checked out code now present on main (the merge added the gate document only). Their logs recorded:

- CI run `46769794761`: audit-tooling tests failed; evaluator/collector test imports failed due to the malformed SLO evaluator; provider parity and environment-example tests failed; an asset provenance test raised `NameError: ROOT is not defined`; provider-egress test raised a Python f-string formatting error.
- Repository Integrity run `46769794933`: Python syntax check failed at `scripts/production-slo-evaluator.py:100`.
- Omega Intelligence Fabric run `46769795031`: Python compilation failed on the same evaluator syntax error.
- Supabase Edge Runtime Reconciliation run `46769794171`: provider and embedding worker sources changed without a corresponding runtime snapshot classification.
- Omega Release Readiness run `46769794071`: Python compilation failed on the same evaluator syntax error.
- Supabase migration replay, runtime contract, migration security audit, capability evidence, supply-chain/SBOM, contracts, production contract, object contract, workflow contract, and CodeQL runs completed successfully.

The corrective change preserves the security gates. The two changed Edge Functions are classified `PENDING_DEPLOY`, not falsely marked as deployed, until authorized Supabase deployment and fresh provider verification occur.

### P0/P1 release blockers — still not cleared by these merges

1. **Credential containment (#682 / #833):** the previous audit found 30 credential-shaped occurrences representing 22 distinct candidate values in attached project documents. They are not confirmed active credentials. Provider-side verification, rotation/revocation, and secret-store validation remain owner actions. Never copy values into repository code, logs, or reports.
2. **Owner MFA (#692):** enrollment, enforcement, challenge, and recovery evidence remain unverified. Complete this through the authorized identity-provider workflow with tested recovery before enforcement.
3. **Main branch protection (#1338):** ruleset activation remains an administrator action. Require reviewed PRs and blocking checks; do not bypass or weaken required checks.
4. **Supabase leaked-password protection:** the last recorded Security Advisor reported the warning and the organization was on a plan that did not include provider-side HIBP protection. Re-query the provider before changing this status. Compensating controls are not equivalent.
5. **Supabase preview branching (#1657):** isolated PR database previews were not available on the last recorded plan. Do not upgrade or incur costs without explicit owner approval.
6. **Payment lifecycle (#802):** signed provider test events, idempotency, ledger reconciliation, entitlement transitions, refund/reversal, and reconciliation have not been evidenced end-to-end. Keep payment feature flags dormant.
7. **Provider readiness (#688 / #802):** the last recorded registry inventory had 13 UNCONFIGURED, unauthenticated rows. Provider egress source hardening now exists, including HTTPS/exact-host allowlisting, redirect rejection, and bounded JSON response handling; however, DNS rebinding/connection-time destination enforcement is not solved by URL validation. Do not mark any provider READY without owner-approved controlled egress/DNS policy, reviewed provider domains, configured credentials, and authenticated positive/negative runtime tests.
8. **Edge Function parity (#844):** prior entrypoint/JWT parity evidence is dated and incomplete. Secret-presence fingerprints, transitive imports/complete deployed bundle fingerprints, and authorized/unauthorized/malformed/replay runtime tests must be refreshed against the exact deployed functions.
9. **Storage/media (#1340 / #1341):** MIME allowlisting, byte-signature enforcement across every upload path, malware scanning/quarantine, rights clearance, catalog reconciliation, and controlled production upload/download/delete evidence remain incomplete. Keep unreviewed assets private and unpublished.
10. **Monitoring and recovery (#1048):** the collector and evaluator improve read-only evidence handling, but persisted operational telemetry, a verified external alert destination and acknowledgement path, and a provider-level restore drill with measured RPO/RTO remain outstanding.
11. **Missions (#925):** the mission/task catalogue exists, but the last recorded inventory did not show persisted member lifecycle state. Do not present definitions as earned member progress.
12. **Browser regression (#1658):** the Python runner exists, but the checked-in `.github/workflows/browser-release-evidence.yml` still runs the existing Playwright production suite and does not invoke `scripts/run-browser-regressions.py`. The 22 Python browser-oriented tests are therefore not claimed executed by that workflow. Workflow integration and two consecutive clean Chromium runs remain required before promoting it to a required check.

### Release decision

**NOT 10/10 — RELEASE BLOCKED.** The latest merges strengthen collection and validation of evidence, but they do not clear provider-side, identity, payments, media, browser, monitoring, recovery, or exact production-parity blockers. CI success must be verified from the actual run/check records for the exact main SHA; an empty or unavailable status response is not a pass. No missing evidence may be replaced with a simulated success state.

# Ω SYD OMEGA — Production 10/10 Gate