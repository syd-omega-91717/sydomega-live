# Production synthetic probe — operating contract

**Implementation:** `scripts/production-http-evidence.py`  
**Schedule:** `.github/workflows/production-http-evidence.yml` runs every six hours and supports manual execution from `main`.  
**Scope:** anonymous, read-only HTTPS requests; no login, database mutation, migration, deployment, or provider credential access.

## What the probe now verifies

For each configured origin (by default `https://sydomega.com`, `https://www.sydomega.com`, and `https://sydomega.pages.dev`):

1. HTTPS origin syntax, TLS validation, bounded redirects, and allowlisted final hosts.
2. Root response success, HTML content type, document marker, and the SYD OMEGA title identity marker.
3. CSP, HSTS, X-Content-Type-Options, X-Frame-Options, and Referrer-Policy presence.
4. Release manifest availability, JSON content type, no-cache/no-store behavior, schema, project identity, and 40-character commit SHA.
5. Exact manifest SHA equality with the checked-out `main` commit when `--expected-sha` is supplied.
6. Identity and HTTP 200 checks for the critical public routes: account, profile, world, news, media, privacy, terms, and vault.
7. Cross-origin release SHA parity when all supplied origins return valid manifests.
8. Root and critical-route request latency observations in milliseconds.

A generic provider error page or unrelated HTML page returning HTTP 200 is not accepted as a healthy platform surface.

## Evidence and retention

The scheduled workflow writes machine-readable JSON, uploads it as a 30-day artifact even when the probe fails, and fails the workflow if any origin or required check fails. The report includes a provenance envelope with source workflow, production/custom environment, checked commit SHA, UTC observation time, correlation ID, workflow run ID/attempt, and a 12-hour freshness expiry. It also records per-origin checks, failures, manifest identity, and observed HTTP latency. It does not contain user data or credentials.

## Public Hacker News Edge Function probe

The same scheduled run also probes the public `intel-feed` Edge Function at the configured Supabase project URL. It checks HTTPS/redirect host, HTTP 200, JSON response shape, browser CORS allowance, a timezone-aware `fetched_at` no older than 15 minutes, item count, and each returned item's title, HTTP(S) URL, source label, points, comments, and age.

- A fresh, valid, non-empty feed with at least one item whose rounded age is 23 hours or less (the feed rounds item age to whole hours) is reported as `truth_state=LIVE`.
- A fresh, valid feed containing only older items is reported as `truth_state=PARTIAL`.
- A fresh, valid but empty feed is reported as `truth_state=UNAVAILABLE` while the endpoint transport/schema check can still pass. It is never mislabeled as live data.
- The probe records fresh-item count and newest/oldest item age in hours, not headline text.
- A stale, malformed, non-JSON, wrong-host, or failed response fails the feed probe.
- The probe records counts and status only; it does not copy headline text into telemetry or mutate the source registry.

This verifies the deployed public proxy and its upstream-derived response shape. It does **not** complete the wider data-ingestion pipeline: there is no persisted ingestion run, normalized canonical record, content hash, lineage edge, event/evidence record, or automatic `omega_data_sources` truth-state transition. Hacker News remains `UNVERIFIED` until that full pipeline and authorized source-registry verification are complete.

## SLI/SLO interpretation

The probe supplies evidence for:
- **Public-origin availability:** successful HTTPS root and route responses.
- **Application identity:** the expected platform marker in the HTML title.
- **Release freshness:** manifest commit SHA matches the current checked-out main commit.
- **Release consistency:** canonical hosts and Pages origin serve the same commit.
- **Transport security:** certificate-validated HTTPS, redirect constraints, and required security headers.
- **Synthetic request latency:** measured root and critical-route response times.

The latency values are observations, not yet an enforced percentile SLO. The workflow's six-hour schedule also cannot establish a high-resolution availability percentage; it only proves the sampled requests at the recorded times. No monthly uptime percentage should be derived from these sparse probes.

## Explicitly not proven

This probe does not establish:
- authenticated member journeys, MFA, account recovery, or role authorization;
- successful Supabase database queries, RLS behavior, or writes;
- Edge Function business-logic success or provider credential validity;
- payment checkout, signed webhook delivery, settlement, refund, or entitlement;
- client-side JavaScript execution, browser rendering, accessibility, or interaction quality;
- alert delivery, on-call acknowledgement, backup/PITR readiness, or restore success.

Those require separate authenticated, isolated, and approved tests. Do not convert an anonymous HTTP pass into a platform-wide LIVE or healthy claim.

## Operational ownership and response

- **Probe owner:** repository/release engineering.
- **Failure response:** inspect the JSON artifact, classify DNS/TLS, HTTP, identity, manifest, route, header, or latency findings, then open an incident record with the failing run ID and exact commit SHA.
- **Recovery:** use the established Cloudflare exact-SHA verification and controlled release rollback path. Do not alter production state from this probe.
- **Alerting limitation:** this workflow's failure is visible in GitHub Actions and configured GitHub notifications; a dedicated paging/on-call integration is not established by this change.
