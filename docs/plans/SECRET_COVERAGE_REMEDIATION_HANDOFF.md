# Edge Function secret-coverage remediation handoff

**Audit source:** `scripts/secret-coverage-audit.py` executed by CI against the repository checkout on 2026-11-30.  
**Related:** provider activation runbook, issue #682/#833, PR #1666.  
**Scope:** source names and checker declarations only. No secret values, fingerprints, live provider calls, or Supabase configuration were accessed.

## Verified static inventory

| Measure | Result |
|---|---:|
| Edge Function source files scanned | 34 |
| Secret-shaped source names | 11 |
| Names in `scripts/check-secrets.sh` | 5 |
| Names without checker coverage | 4 |
| Platform-managed names excluded from app checker gap | 2 |
| Dynamic provider secret families | 1 |
| Resolved dynamic environment reads | 1 |
| Unresolved dynamic environment reads | 0 |

Two platform-managed source names are excluded from the app-managed checker gap: `SUPABASE_SECRET_KEYS` and `SUPABASE_SERVICE_ROLE_KEY`. The audit inventories both but does not require them to be duplicated in the third-party checker.

The four uncovered source names are:

- `OPENAI_API_KEY` — optional conversational AI provider credential selected by profile; do not make globally mandatory while Anthropic remains the configured default.
- `OMEGA_EMBEDDING_GATEWAY_SECRET` — embedding gateway credential read by `omega-knowledge-embedding-worker`.
- `OMEGA_MEDIA_PROVIDER_SECRET` — media provider credential read by `omega-media-worker`.
- `OMEGA_PROVIDER_WORKER_SECRET` — shared worker authentication secret read by `omega-provider-worker` and `omega-knowledge-embedding-worker`.

The dynamic family is `OMEGA_PROVIDER_*_SECRET`, constructed from `provider_key` by `omega-provider-worker`. Concrete provider names must be reconciled against the provider registry. Do not require all 12 creative adapters to have credentials while their registry state is `UNCONFIGURED`; a provider-specific secret becomes a requirement only when the provider is intentionally moved to `READY`.

The initial scan reported one unresolved read: `Deno.env.get(name)` in `supabase/functions/_shared/omega-model-router.ts`. Source review confirmed that the reader is used through `readEnv`, and the secret-bearing argument is constrained by the exact `keyName` branch to `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`; model/profile override variables are configuration, not credentials. The follow-up scanner now records this as a `resolved_dynamic_reads` entry only while that exact mapping and `readEnv(keyName)` call remain present. If the source changes, the read returns to the unresolved list. Positive and negative regression tests cover both cases.

## Required owner-lane remediation

`scripts/check-secrets.sh` and Edge Function source are in the Claude Code ownership lane. This document does not modify either.

1. Extend checker coverage for the three worker/gateway names, mapped to the actual active worker functions.
2. Represent `OPENAI_API_KEY` as optional or profile-conditional; it must not cause a false failure when the selected profile uses Anthropic.
3. Add a registry-aware check for `OMEGA_PROVIDER_*_SECRET` only for provider rows intentionally marked `READY`. Do not print values or infer that a registry row is configured from source alone.
4. Decide whether URL/configuration variables such as `OMEGA_EMBEDDING_GATEWAY_URL` and `OMEGA_MEDIA_PROVIDER_URL` belong in a separate required-configuration check; they are not secrets but are required for those provider paths.
5. Preserve the model-router source-pattern regression: the reviewed generic reader is resolved only while the static API-key mapping remains intact; unrelated dynamic reads must remain unresolved.
6. Run the checker only in an authenticated owner-controlled environment. It must continue to print names/status only, never values.

## Non-actions and evidence boundary

- No secrets were read, set, rotated, revoked, or fingerprinted.
- No provider registry rows or live Supabase settings were queried or changed.
- No worker was deployed or invoked.
- No payment, AI, embedding, media, or creative provider was activated.
- A source reference does not prove that a credential exists or is valid.
- A missing checker declaration does not prove the credential is absent; it proves only that the repository checker does not currently account for that source name.

## Acceptance for closure

- Every direct source secret read is mapped to required, optional, platform-managed, or dynamically gated coverage.
- The dynamic provider family is reconciled to READY registry rows without exposing secret values.
- The checker and its tests report missing names safely and fail when a required credential is absent.
- Provider-specific authenticated health and request evidence is recorded separately from this static inventory.

## Implementation and live registry re-check — 2026-12-08

The checker/source-coverage gap is now closed in source:

- `OMEGA_PROVIDER_WORKER_SECRET` is declared REQUIRED for both active worker endpoints: `omega-provider-worker` and `omega-knowledge-embedding-worker`.
- `OPENAI_API_KEY` is declared OPTIONAL because OpenAI routing is profile opt-in; Anthropic remains the default.
- `OMEGA_EMBEDDING_GATEWAY_SECRET` is OPTIONAL until the `embedding_http` provider is intentionally READY.
- `OMEGA_MEDIA_PROVIDER_SECRET` is OPTIONAL until the media provider is intentionally READY.
- `scripts/secret-coverage-audit.py` now distinguishes REQUIRED from OPTIONAL declarations. Its tests assert that optional credentials are covered without being made globally mandatory.
- `scripts/check-secrets.sh` reports optional credentials without failing unrelated deployments. Its counters use strict-shell-safe arithmetic under `set -e`.

A read-only live query of `public.omega_provider_registry` returned 13 rows; all 13 provider statuses were `UNCONFIGURED`, including `embedding_http`. Therefore no provider-specific `OMEGA_PROVIDER_<KEY>_SECRET` is currently required by a READY provider row. The dynamic family remains explicitly gated: when a provider is moved to READY, its exact URL/secret names must be added to the required check and its authenticated positive/negative runtime tests must pass.

**Evidence boundary:** this closes the static checker-name coverage gap, not provider readiness. No secret values were read, printed, set, rotated, or validated. The live query read provider keys and statuses only. The static audit remains PARTIAL while the dynamic provider family exists and is intentionally gated.

