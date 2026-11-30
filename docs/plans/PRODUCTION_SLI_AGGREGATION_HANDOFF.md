# Production SLI evidence aggregation handoff

**Status:** offline aggregator and regression tests authored; scheduled artifact retrieval remains a workflow-owner task.  
**Related:** `config/monitoring-sli-slo.json`, `scripts/production-http-evidence.py`, `scripts/aggregate-production-sli-evidence.py`.  
**Owner boundary:** workflow integration is in the Claude Code ownership lane. This document does not modify workflows or monitoring configuration.

## Current evidence source

`.github/workflows/production-http-evidence.yml`:
- runs on a six-hour schedule (`17 */6 * * *`) and manual dispatch;
- refuses non-main dispatch;
- runs the read-only production probe against the exact main SHA;
- uploads `production-http-evidence.json` even when the probe fails;
- names artifacts `production-http-evidence-<run_id>`;
- retains artifacts for 30 days.

The artifact records provenance, UTC observation time, a 12-hour freshness TTL, commit SHA, per-origin checks, release manifest, response headers, and root/route latency observations.

## What the aggregator does

`scripts/aggregate-production-sli-evidence.py` consumes a directory of downloaded and extracted JSON artifacts. It is offline and read-only.

- Accepts only schema-v1, read-only, production artifacts from the exact production evidence workflow.
- Validates provenance, UTC timestamps, the 12-hour freshness envelope, expected production origins, and result/check consistency.
- Deduplicates exact repeated artifacts by correlation ID and excludes conflicting duplicates.
- Keeps historical samples in the 30-day window even when the newest sample has become stale; current freshness and historical coverage are reported separately.
- Counts root and all critical-route request attempts in the sampled availability denominator. A request exception is a completed failed attempt; a missing route attempt is incomplete and reduces coverage.
- Measures route identity, release-manifest parity, and required response-header presence separately.
- Computes nearest-rank p95 only from successful HTTP observations and only when at least 20 observations exist.
- Reports expected six-hour sample slots (120 per origin for 30 days), actual coverage, rejected artifacts, missing manifests/headers, and freshness.
- Leaves every target marked PROPOSED and every result marked AGGREGATED_NOT_ENFORCED; it never declares an enforced SLO or continuous uptime.

A failed manifest does not discard otherwise valid HTTP/header/latency evidence. Missing or invalid manifests reduce release-freshness evidence instead.

## Required workflow-owner integration

1. Add a separate scheduled aggregation job/workflow after the production evidence run. Do not put the aggregation work in fast PR CI.
2. Use read-only `actions:read` permission to enumerate the previous 30 days of `production-http-evidence-<run_id>` artifacts from main-branch runs.
3. Include artifacts from failed probe runs; the probe workflow uploads the JSON before failing the job.
4. Download and extract each JSON report into a single directory. Missing artifacts must remain missing so coverage falls; do not fabricate placeholder successes.
5. Run:
   ```sh
   python3 scripts/aggregate-production-sli-evidence.py \
     --input-dir artifacts/production-http-evidence \
     --window-days 30 \
     --json
   ```
6. Upload the aggregate JSON as a separate 30-day artifact, including partial/unavailable reports for auditability.
7. Preserve a nonzero/partial status in the artifact; do not convert PARTIAL or UNAVAILABLE to green.
8. Do not promote proposed targets to enforced SLOs or make this an alert/merge gate until retention, sample coverage, alert ownership, and incident response are approved.

## Interpretation boundary

- Six-hour synthetic probes are sampled public HTTP evidence, not continuous uptime.
- These probes do not measure authenticated journeys, backend/database success, provider health, payment completion, alert delivery, or restore/recovery time.
- A 100% sampled result is not proof of 100% availability between samples.
- The current catalog's proposed targets remain non-enforced.
- No production artifact was downloaded or aggregated as part of this code change; no live SLI result is claimed.

## Tests

The test suite covers provenance rejection, future/stale evidence, missing coverage, failed HTTP denominators, duplicate conflicts, invalid manifests, p95 minimum sample count, unapproved origins/ports, and safe output.
