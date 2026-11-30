# Edge Function secret-name coverage — 2026-11-30

**Status:** source inventory complete; checker coverage is incomplete.  
**Scope:** static repository source and `scripts/check-secrets.sh` declarations only.  
**Evidence:** CI test `test_live_repository_inventory_runs_and_reports_names_only` on the associated pull request.  
**No live secrets were read. No provider calls or Supabase writes were made.**

## Findings

The audit scans all 34 tracked TypeScript, JavaScript, and MJS files under `supabase/functions/`.

| Measure | Result |
|---|---:|
| Function source files scanned | 34 |
| Secret-shaped source names | 10 |
| Names listed by `scripts/check-secrets.sh` | 5 |
| App-managed source names absent from the checker | 4 |
| Platform-managed legacy name excluded from the app checker gap | 1 |

The five names currently listed by the checker are `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, and `TWELVE_DATA_API_KEY`.

## Missing checker coverage

These four names occur in Edge Function source but are not represented in the current checker declarations:

| Name | Source location | Operational meaning |
|---|---|---|
| `OPENAI_API_KEY` | `supabase/functions/_shared/omega-model-router.ts` | Optional OpenAI route selected per AI profile; not necessarily required for an Anthropic-only deployment |
| `OMEGA_EMBEDDING_GATEWAY_SECRET` | `supabase/functions/omega-knowledge-embedding-worker/index.ts` | Credential for the configured embedding HTTP gateway |
| `OMEGA_MEDIA_PROVIDER_SECRET` | `supabase/functions/omega-media-worker/index.ts` | Credential for the configured media provider |
| `OMEGA_PROVIDER_WORKER_SECRET` | `supabase/functions/omega-provider-worker/index.ts` and `supabase/functions/omega-knowledge-embedding-worker/index.ts` | Shared worker authentication secret used by both worker entrypoints |

The checker should distinguish mandatory deployment prerequisites from optional provider configuration. In particular, the optional OpenAI profile must not make an Anthropic-only deployment fail its required-secret check.

## Dynamic provider credential family

`omega-provider-worker` derives provider credential names from the provider registry key:

- `OMEGA_PROVIDER_<PROVIDER_KEY>_URL`
- `OMEGA_PROVIDER_<PROVIDER_KEY>_SECRET`

The secret family is reported as `OMEGA_PROVIDER_*_SECRET`. Concrete provider keys are runtime registry data and were not queried for this static audit. The checker therefore needs an explicit policy for validating the dynamic family: either an owner-maintained provider-key allowlist, or a separate authenticated registry-backed audit that returns names/status only. It must not print credential values.

## Platform-managed key boundary

`SUPABASE_SERVICE_ROLE_KEY` is used only as a legacy fallback in the shared Supabase key resolver and is excluded from the app-managed third-party secret gap. Supabase platform key configuration belongs in its own key-migration verification; do not duplicate or rotate platform-managed keys through this checker.

## Required remediation — owner lane

1. Extend `scripts/check-secrets.sh` to report the two worker shared/gateway secrets by name, without reading or displaying their values.
2. Represent `OPENAI_API_KEY` as optional unless the OpenAI route is explicitly enabled for a profile.
3. Define how provider-registry-derived `OMEGA_PROVIDER_<PROVIDER_KEY>_SECRET` names are validated; never assume a static list is complete.
4. Add regression tests for required versus optional names, missing secrets, dynamic provider names, and CLI failure behavior.
5. Run the checker against the intended Supabase project and record only configured/missing names. This is an owner-authorized live check and is not part of this static PR.

## Evidence limits

This report does not establish that any of the four credentials is configured, valid, expired, compromised, or needed by the current production feature flags. It does not establish provider readiness or successful end-to-end execution. Those require provider/account-side evidence and approved live verification.
