# SYD OMEGA — Provider Activation and Evidence Runbook

**Status:** implementation/evidence plan; not a claim that any provider is configured or live.  
**Prepared:** 2026-11-30  
**Scope:** credential containment prerequisites, conversational AI, embeddings, creative provider adapters, payments, and production evidence.

## 1. Purpose and release rule

This runbook separates the provider surfaces that are easy to confuse. A registry row, environment-variable name, installed connector, HTTP 200, or successful CI run is not proof of an operational integration.

A provider capability may be labelled **LIVE** only after:
1. its credential has been rotated or independently confirmed safe at the issuing provider;
2. the replacement credential is stored in the designated server-side secret manager;
3. an authenticated, real request succeeds against the intended provider/model;
4. response identity and required artifact/data integrity checks pass;
5. failure, timeout, quota, retry, and authorization-denial paths are exercised;
6. non-secret evidence is recorded with timestamp, environment, provider, model/capability, request/trace ID, result, and test operator.

Otherwise use **UNAVAILABLE**, **PARTIAL**, **SIMULATED**, or **USER-CREATED** as applicable. Never write fake provider success, fabricated usage, invented token counts, or synthetic ledger/telemetry rows.

## 2. Provider surfaces — keep them separate

### 2.1 Conversational AI inference

**Implementation:** `supabase/functions/_shared/omega-model-router.ts`, called by the authenticated `concierge` Edge Function.

- Supported router providers in source: `anthropic` and `openai`.
- Default provider for all three profiles is Anthropic.
- Optional OpenAI routing is selected per profile with `OMEGA_AI_PROVIDER_FAST`, `OMEGA_AI_PROVIDER_BALANCED`, or `OMEGA_AI_PROVIDER_REASONING`.
- Credentials read by the router: `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`.
- Model overrides: `OMEGA_AI_<PROVIDER>_MODEL_<PROFILE>`.
- OpenAI service-tier override: `OMEGA_AI_OPENAI_SERVICE_TIER_<PROFILE>`.
- Router profiles are `fast`, `balanced`, and `reasoning`; risk allowlists, input limits, timeouts, quota checks, and usage-record handling are implemented in the shared router.

**Known verification gap:** the repository's `scripts/check-secrets.sh` currently checks the concierge's Anthropic key but does not check `OPENAI_API_KEY` or the per-profile provider/model overrides. The current `secrets-health` function has an Anthropic probe but no OpenAI probe. A configured key must not be inferred from the presence of another provider's key.

**Activation sequence**
1. Complete provider-side rotation/validation for the selected AI key.
2. Configure only that provider's key in Supabase Edge Function Secrets.
3. Keep Anthropic as the default unless an owner-approved profile explicitly selects another provider.
4. Run an authenticated low-risk concierge request in a controlled environment.
5. Verify the returned provider/model, request ID, token usage when the provider supplies it, latency, and the metadata-only `omega_ai_requests` record.
6. Test missing key, invalid key, provider 429/5xx, timeout, malformed response, quota denial, and high-risk profile denial.
7. Verify no secret, prompt content, or sensitive personal context leaks into logs or usage records.
8. Run groundedness, prompt-injection, refusal, privacy, latency, and cost evaluation before expanding traffic.

**Pass evidence:** at least one real request and all required negative-path tests, linked to a provider-side credential validation and a traceable usage record. A fallback response from the browser is not proof of live AI.

### 2.2 Semantic embeddings and retrieval

**Implementation:** `supabase/functions/omega-knowledge-embedding-worker/index.ts`, `omega_provider_registry`, and the knowledge embedding job/chunk tables.

- The dedicated registry provider is `embedding_http`.
- The worker requires `OMEGA_EMBEDDING_GATEWAY_URL`, `OMEGA_EMBEDDING_GATEWAY_SECRET`, a READY provider row, a model, and dimensions.
- It validates source-content SHA-256 before sending content.
- It validates returned model, dimensions, finite numeric vector values, and embedding SHA-256 before accepting success.

**Recorded blocker:** issue #688's latest stated live audit reported zero knowledge chunks, zero embedding jobs, and 15 `ai_memory` rows still pending with zero ready. The embedding provider was recorded UNCONFIGURED and `auth_verified=false`. Refresh these live facts before making a current-state claim.

**Activation sequence**
1. Approve provider, model, vector dimensions, data-processing terms, retention, cost limits, and source eligibility.
2. Rotate and configure gateway credentials; configure worker authentication separately.
3. Verify the registry provider's READY/authenticated state through the owner-controlled procedure.
4. Ingest a small approved, non-sensitive source corpus with provenance and content hashes.
5. Generate embeddings through the worker; verify exact model, dimensions, hash, retry/idempotency, and lease behavior.
6. Run retrieval evaluations for recall, precision, groundedness, stale-source handling, prompt injection, latency, and cost.
7. Confirm unconfigured/unavailable providers leave records pending or unavailable; never mark them READY without provider-generated vectors.

**Pass evidence:** real vectors from the approved provider, verified dimensions/hash, retrieval evaluation results, and a successful authenticated end-to-end query with provenance.

### 2.3 Creative and external provider adapters

The registry migration seeds 12 connector-style adapters:

| Provider key | Display name |
|---|---|
| `adobe` | Adobe |
| `higgsfield` | Higgsfield |
| `runway` | Runway |
| `heygen` | HeyGen |
| `invideo` | Invideo |
| `canva` | Canva |
| `magnific` | Magnific |
| `explain_video_generator` | Explain Video Generator |
| `figma` | Figma |
| `base44` | Base44 |
| `lovable` | Lovable |
| `replit` | Replit |

These 12 registry entries are distinct from the `embedding_http` provider (13 rows in the broader registry inventory) and distinct from conversational AI inference. The migration seeds connector metadata with `auth_verified=false`; an installed ChatGPT connector or a seeded registry row does not establish that the platform's own adapter has provider credentials.

**Adapter contract:** `omega-provider-worker` reads `OMEGA_PROVIDER_<PROVIDER_KEY>_URL` and `OMEGA_PROVIDER_<PROVIDER_KEY>_SECRET`, plus `OMEGA_PROVIDER_WORKER_SECRET`. A provider row must be READY. A successful response is not accepted as a LIVE asset unless it includes a provider asset ID, source URI, and a valid 64-character SHA-256 content hash. Provenance/license metadata should be retained where supplied.

**Activation sequence**
1. Select one provider and one supported capability; do not activate all providers at once.
2. Verify provider account ownership, plan, API permission, terms, data handling, and credential rotation.
3. Configure the provider URL/secret and worker secret in server-side secret management.
4. Validate the adapter's authentication, request schema, idempotency behavior, timeout, and error mapping against a provider test endpoint.
5. Set READY only after the owner-controlled provider verification process succeeds.
6. Submit one non-sensitive test job through the real queue/worker.
7. Verify lease ownership, provider job ID, artifact ID, source URI, SHA-256, license/provenance, storage delivery, and evidence event.
8. Test duplicate delivery, stale worker, timeout, invalid response, provider 429/5xx, and exhausted retries.
9. Keep every other unconfigured provider explicitly unavailable.

**Pass evidence:** one complete PROJECT → ASSET → PROVIDER JOB → WORKER → PROVIDER → VERIFIED ARTIFACT → LIVE ASSET → EVENT/EVIDENCE trace, plus negative-path tests.

### 2.4 Payments and financial lifecycle

**Implementation surfaces:** `supabase/functions/checkout`, `supabase/functions/stripe-webhook`, settlement/refund RPCs, and the financial ledger.

Required server configuration named by source includes `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MAP`, `SITE_URL`, and the Supabase server keys. The environment contract also lists `STRIPE_PUBLISHABLE_KEY`.

**Hard stop:** payments remain dormant unless the owner enables the existing `payments_enabled` flag. Do not change that flag as part of this runbook.

**Activation/test sequence**
1. Confirm credential rotation and Stripe account/environment ownership.
2. Use Stripe test mode and owner-approved test products/prices.
3. Verify checkout identity binding and server-side price allowlisting.
4. Verify raw-body webhook signature validation, timestamp tolerance, event idempotency, and replay behavior.
5. Exercise checkout completion, successful invoice settlement, failed payment, subscription update/cancellation, partial/full refund, duplicate events, and out-of-order events.
6. Reconcile Stripe objects against internal payment/refund ledger entries and entitlement state.
7. Verify zero-decimal and standard currency handling, rounding, and refund reversal invariants.
8. Confirm no entitlement is granted solely because a checkout session completed; settlement evidence must be authoritative.
9. Keep production payments disabled until legal, finance, support, reconciliation, and owner release approvals are complete.

**Pass evidence:** reproducible test-mode lifecycle with signed provider webhooks, idempotent ledger results, exact reconciliation, and no production flag change.

### 2.5 Storage and media ingestion

**Recorded blocker:** release issue #802 states that the `avatars` and `uploads` buckets lacked bucket-level size limits and MIME allowlists at the last recorded live check. Refresh this state before any live configuration change.

Required proof before enabling new upload paths:
- server-side authorization and ownership enforcement;
- explicit per-bucket size and MIME policy;
- byte-signature/file-format validation (not filename or browser MIME alone);
- safe filename/key generation and path traversal resistance;
- checksum verification and bounded upload/download behavior;
- malware/content scanning where required by the file class;
- private-object read authorization and cross-user denial;
- authenticated upload/read/delete lifecycle tests;
- retention, deletion, rights, and provenance handling.

Do not make the avatar bucket private or change bucket policies without auditing all legacy read/upload call sites. Do not publish media merely because a storage object exists.

## 3. Secret-check coverage that must be closed

The current `scripts/check-secrets.sh` declares a limited set of required secrets for `concierge`, `checkout`, `stripe-webhook`, `notify-access`, and `market-price`. It does not cover every secret used by the model router, embedding worker, creative provider worker, or all optional provider profiles.

The current `secrets-health` function probes selected provider APIs (Anthropic, Stripe, Resend, Twelve Data, and Supabase key source). It does not independently validate every provider in the registry; Stripe webhook signing secrets are presence/fingerprint-only because no read-only validation endpoint exists for them.

Do not interpret either tool as a complete provider inventory or universal rotation verifier. The follow-up engineering task is a source-backed secret-name coverage audit, then a safe name-only checker/health-contract expansion with tests. Never print values, hashes/fingerprints, or provider response bodies in CI logs.

## 4. Evidence record template

Record one row per provider/capability, without secret values:

| Field | Required content |
|---|---|
| Provider and capability | Canonical provider key and tested capability |
| Environment | isolated test / staging / production |
| Credential state | rotated / revoked / verified / unknown |
| Provider-side proof | timestamp and provider receipt/reference (non-secret) |
| Configuration proof | secret name present; never its value |
| Request evidence | request/trace ID and UTC timestamp |
| Result | passed / failed / blocked / partial |
| Integrity | response/artifact ID, checksum, model/dimensions as relevant |
| Negative paths | auth, timeout, quota, malformed response, retry/idempotency |
| Data governance | consent, retention, region, rights, and deletion checks |
| Owner approval | named approver and date |

## 5. Ordered execution plan

1. **P0 — Credential containment:** resolve issues #682 and #833 with provider-side revocation/rotation and usage-log review. Source scanning alone does not close this gate.
2. **P1 — Conversational AI:** configure one approved provider and prove real concierge inference plus safety/evaluation evidence.
3. **P1 — Embeddings:** approve one provider/model and prove real vector generation and retrieval quality.
4. **P1 — Storage:** audit upload call sites, implement policy and content validation, then run authenticated and cross-user tests.
5. **P1 — Payments:** complete test-mode lifecycle and reconciliation; keep production payments dormant.
6. **P2 — Creative adapters:** activate one provider/capability end-to-end, then repeat deliberately for other providers.
7. **P2 — Observability and release:** connect real traces to SLOs/alerts and require end-to-end release evidence.

## 6. Explicit non-actions

This document does not:
- rotate, revoke, read, or set credentials;
- deploy Edge Functions or modify live Supabase configuration;
- apply migrations or change RLS/GRANTs;
- enable payments, tokens, KYC, or any monetizable feature;
- claim any provider is authenticated or operational;
- replace legal, finance, privacy, or security approval.

Those actions require provider-side access, owner authorization, and independent evidence.
