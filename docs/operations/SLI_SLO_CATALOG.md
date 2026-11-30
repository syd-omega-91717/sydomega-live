# Production SLI/SLO catalog

**Catalog status:** PARTIAL  
**Validation:** `python3 scripts/validate-sli-slo-catalog.py`  
**Machine-readable source:** `config/monitoring-sli-slo.json`

This catalog defines each service-level indicator with a formula, source, measurement window, target state, and accountable role. It deliberately distinguishes observed-but-not-aggregated evidence from unavailable signals.

## Currently observable from independent probes

The existing six-hour `production-http-evidence` workflow produces read-only evidence for:

- public origin and critical-route availability;
- critical route application identity;
- release-manifest SHA freshness and cross-origin parity;
- required security-header presence;
- root and critical-route HTTP latency observations.

These observations are retained as workflow artifacts. They are not yet aggregated into a historical time series or persisted SLO database. Targets are therefore **PROPOSED**, not enforced. The probe's six-hour cadence is sampled evidence, not continuous uptime monitoring.

## Explicitly unavailable

The following indicators remain unavailable until their source systems and evidence pipelines exist:

- normalized Supabase Auth availability;
- per-function server-side success/error rates with request denominators;
- backend request error rate;
- incident acknowledgement and paging response;
- verified database restore RPO/RTO.

Unavailable does not mean zero, healthy, or passing. The validator rejects a numeric target on an unavailable SLI and rejects a LIVE catalog containing unimplemented indicators.

## Freshness and state rules

- Evidence freshness TTL: 12 hours for the six-hour synthetic probe.
- Fresh evidence: `FRESH`.
- Expired evidence: `STALE`.
- Missing evidence: `UNAVAILABLE`.
- Unknown or stale evidence never counts as healthy.
- A p95 latency value requires at least 20 observations; otherwise the result is unavailable.

## Promotion requirements

An SLI may move from `OBSERVED_NOT_AGGREGATED` to an enforced SLO only after:
1. its source is continuously collected with timestamps, environment, commit, correlation ID, and expiry;
2. aggregation and denominator semantics are tested;
3. stale/missing evidence and incident transitions are covered by tests;
4. an accountable owner approves the threshold;
5. at least one operational review confirms the evidence quality.

Do not publish uptime percentages from sparse probe artifacts or infer zero failures from empty incident tables. The catalog is a control document and validation contract, not evidence that monitoring is fully operational.
