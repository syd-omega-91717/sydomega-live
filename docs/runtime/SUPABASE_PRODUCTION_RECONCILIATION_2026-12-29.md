# Supabase production reconciliation — 2026-12-29

**Project:** `ydqhzvvoyufiiqvzcjns`  
**Repository snapshot:** `273c96d5dbaffa57d989afa33c792f8bf60aec92` (main)  
**Live capture:** `2026-12-28T22:59:07.889Z`

## Executive result

The deployed Supabase database and configured Edge Functions are not missing wholesale deployments. The live/source reconciliation found:

| Area | Live result |
|---|---|
| Database migrations | **448 applied / 448 in repository; exact version parity** |
| Configured Edge Functions | **22 / 22 ACTIVE** |
| Deployed entrypoint source | **22 / 22 exact byte-for-byte matches** against repository main |
| Local-only Edge Functions | **5 intentionally held**, not accidental omissions |
| Edge Function auth configuration | 22 / 22 match `supabase/config.toml` and the auth registry |
| Supabase health advisor | No health lints returned |

`content-ingest` is no longer pending redeploy: its live version is **18**, and its deployed entrypoint matches the repository. The old version-15 warning in the previous capture is superseded.

**Verification boundary:** all 22 deployed `index.ts` entrypoints were compared byte-for-byte. The declared dependencies for `content-ingest`, `omega-provider-worker` and `omega-knowledge-embedding-worker` were also compared byte-for-byte; other dependency bundles were not re-verified. No endpoints were invoked and secret availability, provider quotas and end-to-end workflows remain unproven. Exact source parity is not the same as runtime readiness.

## Edge Functions: what is live and what is held

The 22 ACTIVE functions are listed in `docs/runtime/supabase-edge-functions-live.json`, including their live version, `verify_jwt`, provider bundle SHA-256 and current repository blob SHA.

Five function folders exist in the repository but are deliberately absent from the live provider inventory and `supabase/config.toml`:

| Local-only function | Why it remains held | Release condition |
|---|---|---|
| `graphify-ai-ingest` | Sends member content to Anthropic; the current privacy notice does not disclose that processor and there is no per-member daily cost limit. | Privacy notice/transfer basis and a server-enforced daily quota are implemented and reviewed. |
| `graphify-ai-query` | Same external processing and uncapped-cost boundary. | Same controls as ingest, plus an end-to-end consent test. |
| `checkout` | Moves money; subscription, refund, tax and consumer terms are not approved. | Counsel-approved terms, complete payment/refund flow, webhook reconciliation and explicit owner enablement. |
| `weekly-digest` | Sends member email; unsubscribe and marketing-consent control are not proven end to end. | Consent-gated sending, functioning unsubscribe, Resend processor disclosure and delivery tests. |
| `event-ingest` | No current client or scheduled job calls it. | Deploy only if a real caller/job is introduced and authenticated. |

These are not deployment failures. Deploying them simply because source folders exist would bypass their recorded legal, privacy, cost and product gates.

## Live feature flags

Read-only query of `public.platform_settings`:

| Capability | Live flag |
|---|---|
| Payments | OFF |
| Stripe integration | OFF |
| Weekly digest | OFF |
| KYC intake | OFF |
| Graphify AI processing | OFF |
| Life profile base | ON |
| Life profile items | ON |
| Life daily entries | ON |
| Life people / contacts | OFF |

The Life profile data model is therefore partly active, but contacts/people and AI processing are not. Do not enable external AI analysis or contact/family processing without the required consent, privacy and retention controls.

## Provider integrations

The live `omega_provider_registry` contains **13 providers; 0 configured and 13 UNCONFIGURED**:

`Adobe`, `Base44`, `Canva`, `Embedding HTTP`, `Explain Video Generator`, `Figma`, `HeyGen`, `Higgsfield`, `Invideo`, `Lovable`, `Magnific`, `Replit`, and `Runway`.

Their registry rows have not verified provider authentication. Installing or connecting an app inside ChatGPT does not automatically create a server credential for the SYD OMEGA Supabase project. The project-side API keys/OAuth secrets must be configured in Supabase project secrets and then verified through the provider worker. Do not paste secret values into source files, commits or chat.

The deployed provider worker derives the required environment names from each registry key. For each of the 12 connector providers, configure:
- `OMEGA_PROVIDER_<PROVIDER_KEY>_URL`
- `OMEGA_PROVIDER_<PROVIDER_KEY>_SECRET`

Use the uppercase provider key with non-alphanumeric characters converted to underscores (for example, `explain_video_generator` becomes `EXPLAIN_VIDEO_GENERATOR`). The worker also requires `OMEGA_PROVIDER_WORKER_SECRET` and the exact-host `OMEGA_PROVIDER_HOST_ALLOWLIST`. The embedding gateway uses `OMEGA_EMBEDDING_GATEWAY`. Configure these as Supabase Edge Function secrets, not as public frontend variables. A provider must then be moved to READY only after its endpoint, credential and allowlisted HTTPS host have been verified.

## Storage configuration

Two buckets were found:

| Bucket | Public | Maximum size | MIME allowlist |
|---|---:|---:|---|
| `avatars` | Yes | Not set | Not set |
| `uploads` | No | 50 MiB | Not set |

The private uploads bucket has a size limit but no bucket-level MIME allowlist. Avatar storage is public and has neither a size limit nor MIME restriction. File validation in an application handler is useful but does not replace upload-time bucket constraints. Define allowlists from the actual supported upload types before changing these settings; do not guess a MIME list that could break existing workflows.

## Security and performance findings

| Finding | Live result | Required treatment |
|---|---|---|
| Leaked-password protection | Disabled | Enable in Supabase Auth password-security settings. This is a Dashboard Auth setting, not a database migration. |
| RLS auth initialization-plan warnings | 16 across `member_goals`, `member_profile_items`, `member_daily_entries` and `member_people` | In a reviewed migration, replace row-by-row `auth.uid()` evaluation with `(select auth.uid())` in the affected policies. |
| `omega_private.stripe_refund_state` RLS | Disabled | The live grant audit found only the `postgres` role with table privileges; no `anon` or `authenticated` grants. Keep it server-only and review/enforce RLS as defense in depth through a tracked migration. |
| Unused-index advisories | 325 informational findings | Do not drop indexes solely from this advisory; evaluate workload, retention and query plans first. |
| Health advisor | 0 findings | No health lint was returned in this capture. |

Three other private-schema tables have RLS enabled with no policies. They remain deny-by-default; do not add broad policies merely to silence an informational advisory.

## Member and platform read-model access

The live log sample recorded 403 responses from the authenticated client to `omega_member_life_surface`, `omega_member_product_reality` and `omega_platform_product_reality`. All three views are configured with `security_invoker=true`, and their view-level SELECT grants exist. Their definitions also reference underlying tables that intentionally have no member SELECT grant or remain deny-by-default, including `project_members`, `ai_memory_embeddings`, `knowledge_spaces`, `marketplace_orders`, `capability_registry` and `stripe_webhook_events`. With invoker security, the view cannot read those dependencies, so the complete view query can fail.

Client callers now fail closed unless `window.__OMEGA_READ_MODEL_ACCESS === true`. The default is disabled: Life and Data Observatory render explicit UNAVAILABLE states, the generic product-reality adapter rejects with `READ_MODEL_ACCESS_PENDING`, and Intelligence keeps its separately authorized sources while marking only the restricted platform projection unavailable. Do not set this switch until a reviewed member-scoped projection and exact base-table grants are proven in the production role context.

This is a genuine read-model integration gap, not a reason to weaken RLS. Do **not** grant broad SELECT on those tables and do **not** switch these views to SECURITY DEFINER. The correct remediation is to refactor the member projections to use only explicitly member-scoped, already-authorized sources and return `UNAVAILABLE` for protected domains until a narrowly scoped design is approved. The platform-wide projection must remain owner-only and must not expose global financial or marketplace aggregates to ordinary members.

No database migration was applied for this issue. A tracked migration must be generated with the Supabase CLI, reviewed, replayed against a test database and then applied to production; that CLI is not available in this execution environment. Until this is fixed, the Life and Product Reality read models must remain visibly `PARTIAL` / `UNAVAILABLE`, never synthesize zero values or claim full coverage.

## Ordered completion plan

1. **Auth hardening:** enable leaked-password protection in the Supabase Dashboard and verify the security advisor clears.
2. **Provider credentials:** configure the required provider secrets in Supabase, starting with the embedding and media providers actually used by enabled features. Verify each through the server-side provider worker; leave unconfigured providers visibly unavailable.
3. **Storage hardening:** define upload MIME allowlists and an avatar size limit from supported file types, then apply the settings through the supported Storage configuration path.
4. **RLS performance:** create a tracked Supabase CLI migration for the 16 `auth.uid()` policy optimizations; test it against a branch/database before production.
5. **Private financial table:** review `omega_private.stripe_refund_state` and add defense-in-depth RLS in a tracked migration without granting client access.
6. **Feature releases:** satisfy each held function's privacy/legal/consent/quota condition before registering and deploying it. `event-ingest` stays local until a real caller exists.
7. **Repair member read models:** refactor the three invoker views to avoid restricted base tables while preserving RLS; return explicit UNAVAILABLE states for protected data until safe projections exist.
8. **Runtime proof:** invoke each configured endpoint with its correct auth boundary and test its actual database/provider side effects. Do not infer runtime health from an ACTIVE deployment or source match.

## Runtime request evidence — last 24 hours

The Supabase unified log stream showed:
- `market-price`: 490 function requests returned HTTP 200 (average execution approximately 159 ms).
- `intel-feed`: 37 function requests returned HTTP 200 (average execution approximately 562 ms).
- No other configured Edge Function appeared in the sampled function-edge request rows. ACTIVE deployment and source parity therefore do not prove the other functions are exercised.
- The in-app notification cron job is active every minute and calls `omega_private.deliver_in_app_notifications(100)`.
- The Realtime publication currently includes `public.notifications` and `public.sovereign_events`.
- Installed extensions include `pgcrypto`, `vector` (pgvector), `uuid-ossp`, `supabase_vault`, `pgmq`, `pg_net`, `index_advisor`, `plpgsql`, `pg_stat_statements` and `pg_cron`. Other extensions visible in the catalogue are not automatically required; do not install them without a concrete feature dependency.

The log sweep also found avoidable anonymous RPC denials:
- `get_platform_flag`: 144 anonymous POSTs returned 401; 98 authenticated POSTs returned 200. The public wrapper is intentionally authenticated-only because it can read arbitrary platform-setting keys.
- `report_client_error`: 175 anonymous POSTs returned 401. The RPC security policy classifies it as member-authenticated, despite an older migration comment describing anonymous use.
- `profiles`: anonymous HEAD/GET requests were denied; authenticated reads returned 200. The table contains private fields and its RLS policy limits authenticated reads to the member's own row or the platform owner. The global owner-deck waiting chip was issuing an unguarded `HEAD` count against `profiles`; it now checks for a session and confirms `is_owner` before issuing that count. Remaining unauthenticated probes are still denied by RLS; no public profile grant was added.

**Code correction in this PR:** `omega-flags.js` now checks for an authenticated session before calling `get_platform_flag`; `bg.js` now skips `report_client_error` when signed out. This removes the avoidable anonymous RPC failures without broadening database grants or exposing private flags. A blocking test protects both guards.

## What was not changed

This reconciliation did not apply database DDL, alter RLS, change Storage bucket settings, flip feature flags, add secrets, enable payments, enable KYC, or deploy the five held functions. Those operations can affect member data, access control, money movement, external processing or file handling and require the specific preconditions above.

The machine-readable live inventory is `docs/runtime/supabase-edge-functions-live.json`; the go-live gate register is `docs/legal/FUNCTION_GO_LIVE.md`.
