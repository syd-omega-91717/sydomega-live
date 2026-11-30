# Sampled production SLO evidence evaluator

**Implementation:** `scripts/production-slo-evaluator.py`  
**Input:** downloaded JSON artifacts produced by `scripts/production-http-evidence.py`  
**Mode:** local, read-only aggregation; no network access and no production writes.

## Purpose

Aggregate actual synthetic probe artifacts over a bounded time window and expose evidence quality before anyone attempts to declare an availability target. The evaluator does not create monitoring events, alter Supabase rows, send alerts, or claim platform-wide health.

## Default measurement window

| Parameter | Default | Meaning |
|---|---:|---|
| Window | 720 hours | Rolling 30-day evidence window |
| Probe cadence | 6 hours | Current scheduled workflow cadence |
| Expected samples | 120 per origin | 4 scheduled samples/day × 30 days |
| Minimum coverage | 80% | At least 96 samples before status can be `OBSERVED` |
| Maximum age | 24 hours | A more recent sample is required to avoid `STALE` |

The 80% coverage gate is an evidence-availability guard, not an approved SLO target. Manual runs may add samples, but duplicate origin/timestamp pairs are counted once.

## Output states

- `NO_DATA`: no valid sample exists for the origin in the selected window.
- `STALE`: the newest sample is older than the configured maximum age.
- `INSUFFICIENT_DATA`: evidence is fresh but below the minimum sample coverage.
- `OBSERVED`: evidence is fresh and meets the coverage requirement. This means the data can be summarized; it does **not** mean the measured success rate meets an availability target.

For each origin the evaluator reports sample count, coverage ratio, successful/failed full-probe samples, sampled success ratio, newest timestamp, root latency p50/p95/max, per-route sample success, per-route latency p50/p95/max, and failure-check counts.

A route request that fails before a latency can be measured remains in the route denominator as a failed observation. It is not silently omitted.

## Usage

Download the `production-http-evidence-*` workflow artifacts from GitHub Actions and pass the extracted JSON files:

```bash
python3 scripts/production-slo-evaluator.py ./evidence/*.json
python3 scripts/production-slo-evaluator.py ./evidence/*.json --json
python3 scripts/production-slo-evaluator.py ./evidence/*.json \
  --window-hours 720 --sample-interval-hours 6 --max-age-hours 24 \
  --min-coverage 0.8 --as-of 2026-11-30T12:00:00Z --json
```

The `--as-of` option makes historical evaluations reproducible. It must include a timezone.

## Evidence boundaries

- The underlying probe is sampled every six hours; a short outage between samples may be missed.
- The sampled success ratio is not continuous uptime, an SLA, an error-budget burn rate, or a contractual availability metric.
- Latency percentiles describe only the downloaded samples; they are not user-perceived browser latency or a percentile over all requests.
- The evaluator requires downloaded artifacts; it does not yet retrieve, persist, or retain a rolling 30-day history automatically.
- No authenticated member journey, MFA, database/RLS, Edge Function business operation, payment, provider, backup, restore, or alert-delivery health is inferred.
- No target thresholds are enforced here. SLO targets and error budgets require explicit owner approval and a sufficiently dense, independently retained measurement stream.

## Next integration gate

The remaining #1048 work is operational: automatically collect and retain probe artifacts for the full rolling window, run this evaluator on a schedule, define approved SLO targets and alert thresholds, persist only evidence-backed health/incident state, and prove alert delivery and recovery. Do not create green records when samples are missing or stale.


## Evidence integrity protections

The evaluator rejects a report when the origin-level `passed` flag disagrees with its individual checks, or when a report repeats a check name. For the same origin and observation timestamp, byte-level file identity is not required, but the normalized measurement must agree: pass state, check results, root latency, route latencies, and failure names. Identical repeated samples are counted once; conflicting duplicates are rejected rather than silently selecting whichever file happens to be processed first.

These checks protect the aggregation from inconsistent or conflicting downloaded artifacts. They do not cryptographically authenticate the artifact producer. Preserve the original workflow artifact and its GitHub run/attempt metadata as provenance evidence.

The artifact validator also requires each measurement origin to be a bare HTTPS origin (no credentials, non-root path, query, fragment, or non-standard port) and requires a non-empty, uniquely named check list. The top-level pass state must equal the conjunction of all check results.


## Automated read-only artifact collection

After authenticating the GitHub CLI for the repository, collect the most recent rolling-window artifacts and evaluate them in one command:

```sh
gh auth status
python3 scripts/collect-production-slo-evidence.py --json
```

The collector lists completed runs of the main-branch production HTTP evidence workflow, downloads each matching run-specific artifact into a temporary directory, verifies the artifact's workflow path, run ID, and commit SHA against GitHub run metadata, then invokes the local evaluator. This is provenance correlation, not a cryptographic signature or independent attestation of the artifact contents. It includes failed completed runs when their artifacts exist; cancelled and incomplete runs are excluded. Missing artifacts are counted and never replaced with synthetic samples.

Useful controls:

```sh
python3 scripts/collect-production-slo-evidence.py --window-hours 24 --sample-interval-hours 6 --max-age-hours 12 --min-coverage 0.8
python3 scripts/collect-production-slo-evidence.py --as-of 2026-11-30T12:00:00Z --json
```

The collector requires an authenticated GitHub CLI session and read access to Actions artifacts. It does not call the production domains, change workflow runs, write repository files, persist metrics, create incidents, or send alerts. Downloaded files are held in a temporary directory and removed after evaluation. A report remains sampled evidence, not continuous uptime or an approved SLO.
