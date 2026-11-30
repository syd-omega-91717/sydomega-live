Production evidence audit tests live in test_production_evidence_audit.py and are discovered by the repository's existing unittest discovery gate.

The read-only sampled production SLO evidence evaluator is implemented in
`scripts/production-slo-evaluator.py` and covered by
`test_production_slo_evidence.py`. It aggregates downloaded synthetic-probe
JSON artifacts only; it does not claim continuous uptime or write production
health records. See `docs/operations/PRODUCTION_SLO_EVIDENCE.md` for the
evidence contract and operating limits.


The read-only GitHub Actions artifact collector is implemented in
`scripts/collect-production-slo-evidence.py` and covered by
`test_collect_production_slo_evidence.py`. It verifies run ID, workflow path,
and commit SHA provenance before passing downloaded artifacts to the evaluator.
The production HTTP probe also checks the public Hacker News `intel-feed`
Edge Function response for HTTPS/host integrity, JSON shape, freshness, and
item schema. Empty responses remain `UNAVAILABLE`; the probe does not
automatically promote the `omega_data_sources` truth state.
