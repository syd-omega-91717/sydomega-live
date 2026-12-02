# Ω SYD OMEGA 91717 — 999-Point Classification Register

**Generated artifact:** `OMEGA_999_POINT_CLASSIFICATION_REGISTER_20261202.csv`  
**Generator:** `scripts/omega-999-classification-register.py`  
**Canonical source index:** `OMEGA_999_POINT_SOURCE_REGISTER.json`  
**Canonical dispositions:** `OMEGA_999_CONCEPT_REGISTRY.json`

## What the register contains

- 399 explicit `* N.` source-bullet occurrences, preserving original wording, source line, section and subsection.
- 391 unique point numbers, including eight duplicated point numbers represented as separate source occurrences.
- 14 appended `Node NNN` records from the concept registry.
- 413 total rows, each joined to a governed `ledger_status` and non-empty evidence reason.

## Two different classification fields

- `source_triage` preserves the source register's candidate/heuristic classification. It is not an approval, safety determination or implementation claim.
- `ledger_status` and `ledger_evidence` are the separately governed disposition from the canonical concept registry. Statuses include `SHIPPED`, `PARTIAL`, `PROPOSED`, `NEEDS_DECISION`, `DECIDED`, `RND_OR_LORE` and `REJECTED`.

A `SHIPPED` or `PARTIAL` label is only as strong as its cited repository evidence; this register does not replace live provider, authorization, persistence, test or production verification.

## Missing-number boundary

608 numbers in the 1–999 range are absent from the explicit source-bullet inventory. They are not fabricated into requirements or register rows. Inline references, section ranges and unnumbered prose remain separate source evidence.

## Reproducibility

Run:

```sh
python3 scripts/omega-999-classification-register.py
python3 scripts/omega-999-classification-register.py --check
python3 -m unittest scripts/tests/test_omega_999_classification_register.py -v
```

The contract suite runs the generator in `--check` mode and fails if the committed CSV drifts from either canonical source.
