# Contract suite runner and ledger drift repair

Date: 2026-12-03

## Trigger

Main commit `e647301ee6a69adbe06f94a6a2aac2c269d66115` had one failing
Contracts workflow. The unified suite reported two failures:

- `idea-ledger`: generated ledger drifted from the current B250 evidence in
  `docs/OMEGA_999_CONCEPT_REGISTRY.json`.
- `omega-srs-runtime`: the runner prepended Python to every command, so it
  attempted to open the literal executable name `node` as a Python file.

## Repair

- Dispatch `.py` gates through the active Python interpreter.
- Execute non-Python commands directly; return a clear exit-127 diagnostic if
  the executable is unavailable.
- Add regression tests for Python dispatch, native Node dispatch and missing
  executables.
- Pin Node setup in the Contracts workflow using the repository's `.nvmrc`
  and the repository's already-approved setup-node action SHA.
- Refresh the generated idea ledger to match the current B250 source evidence.

## Safety boundary

The SM-2 scheduler implementation and persisted review data are unchanged.
The B250 evidence explicitly excludes unsupported Digital Twin and biological
forgetting-prediction claims. No production database, secrets, provider settings
or payment controls are changed.

## Verification required

The PR must pass the full Contracts suite, CI, CodeQL, migration replay,
supply-chain/SBOM and production release verification. After merge, the exact
main SHA must independently pass Cloudflare Production Release Verification.
