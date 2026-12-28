# Edge Functions: what is live, what is held, and what unlocks each

Provider inventory refreshed 2026-12-28T22:59:07.889Z; reconciled 2026-12-29. All 22 configured functions are ACTIVE, and all 22 deployed entrypoints match their current repository source at commit `273c96d5dbaffa57d989afa33c792f8bf60aec92` (captured 2026-12-28). The declared dependencies for content-ingest and the two outbound-egress workers were also compared byte-for-byte; other dependency bundles, runtime invocation, secret presence and end-to-end workflows are separate checks. The five local-only functions remain held intentionally; see the gates below. The full database, storage, provider, Auth and security reconciliation is documented in [SUPABASE_PRODUCTION_RECONCILIATION_2026-12-29.md](../runtime/SUPABASE_PRODUCTION_RECONCILIATION_2026-12-29.md).

A function absent from `supabase/config.toml` never deploys, and merging a change to that file
deploys to production, so "go live" is always a reviewed PR that also updates
`config/omega-edge-function-auth.json` and `docs/runtime/supabase-edge-functions-live.json`
(`scripts/edge-function-auth-config-contract.py` fails if the three disagree).

## Provider inventory (22 ACTIVE; 22 exact entrypoint matches; captured 2026-12-29)

All 22 names below match both `supabase/config.toml` and `config/omega-edge-function-auth.json`. The provider `verify_jwt` setting matches the auth registry for every function. All 22 deployed `index.ts` entrypoints were retrieved and compared byte-for-byte with the current repository entrypoints. Dependency files were not re-compared in this capture. A deployed function is not automatically a proven working business flow: secret presence, invocation results and downstream delivery still require separate tests.

**`content-ingest` redeploy resolved:** Supabase now reports version 18, and its deployed entrypoint exactly matches the current repository source. The previous version-15 pending-redeploy note is superseded.

**Verification boundary:** 22 of 22 deployed entrypoints match byte-for-byte. This pass did not re-verify additional dependency files, runtime request behavior, secret availability, quotas, or end-to-end workflows.

| Function | Provider version | `verify_jwt` | Auth mode | Source parity | Security boundary / purpose |
|---|---:|---:|---|---|---|
| `agent-execute` | 46 | true | `SUPABASE_JWT` | Exact entrypoint match | Requires a valid Supabase JWT; handler performs its own authorization. |
| `concierge` | 59 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `concierge-orchestrator` | 65 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `content-delivery` | 15 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated owner-only delivery endpoint. |
| `content-ingest` | 18 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated owner-only ingestion endpoint. |
| `evidence-graph` | 551 | false | `USER_SESSION` | Exact entrypoint match | Supabase server adapter enforces auth=user and handler requires userClaims.sub. |
| `growth-orchestrator` | 44 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `intel-feed` | 3 | false | `PUBLIC_READONLY` | Exact entrypoint match | Public GET-only Hacker News industry feed; no privileged database writes. |
| `market-price` | 4 | false | `PUBLIC_READONLY` | Exact entrypoint match | Public GET-only stock/ETF quote proxy; dormant (configured:false) until TWELVE_DATA_API_KEY is set; no privileged database access. |
| `notify-access` | 2 | false | `SHARED_SECRET` | Exact entrypoint match | Called by the database through pg_net, never by a member. Requires x-omega-webhook-secret to match the Vault secret notify_access_webhook_secret, read through the server-only RPC public.omega_notify_access_secret(); rejects any other caller with 401 (migration 20261025100000). |
| `omega-knowledge-embedding-worker` | 641 | false | `SHARED_SECRET` | Exact entrypoint match | Worker verifies OMEGA_PROVIDER_WORKER_SECRET in x-omega-worker-secret. |
| `omega-media-worker` | 731 | false | `SHARED_SECRET` | Exact entrypoint match | Supabase server adapter enforces auth=secret. |
| `omega-notification-worker` | 730 | false | `SHARED_SECRET` | Exact entrypoint match | Supabase server adapter enforces auth=secret. |
| `omega-provider-worker` | 552 | false | `SHARED_SECRET` | Exact entrypoint match | Worker verifies OMEGA_PROVIDER_WORKER_SECRET in x-omega-worker-secret. |
| `omega-runtime-gateway` | 735 | true | `SUPABASE_JWT` | Exact entrypoint match | User-authenticated governed runtime gateway. |
| `product-orchestrator` | 68 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `rankings` | 43 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated member leaderboard; caller rank derives only from the verified JWT, body user_id is never trusted. |
| `secrets-health` | 52 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated operational health endpoint. |
| `snapshot-leaderboard` | 45 | true | `SUPABASE_JWT` | Exact entrypoint match | Owner-only on-demand snapshot; the function re-checks profiles.is_owner. The service-key bearer path was removed before deploy (not timing-safe). |
| `stripe-webhook` | 42 | false | `STRIPE_SIGNATURE` | Exact entrypoint match | Webhook authenticates using Stripe's signed raw request body; Supabase JWT verification is not the webhook trust boundary. |
| `studio-canon` | 52 | true | `SUPABASE_JWT` | Exact entrypoint match | Owner-only delivery of unreleased Studios canon; the owner flag is re-checked server-side. |
| `studio-library` | 62 | true | `SUPABASE_JWT` | Exact entrypoint match | Owner-only delivery of the unreleased Studios library (scripts, design documents, catalog); the owner flag is re-checked server-side. |

**Before enabling member-facing stock quotes — licensing gate remains.** Twelve Data's terms were read on 2026-11-04
(`https://twelvedata.com/terms`, "Last updated: January 1, 2026", fetched through a cached copy, so confirm
the live page). What they say, and what it means here:

- **Licence is "Internal Use".** Data may be displayed only to "Authorized Users", defined as the customer's
  *own* employees, contractors and computerized systems (§1, §2.1, §2.2(b)). Members of this platform are
  not that.
- **Showing quotes to members is "external display" / "Redistribution"** (§1, §2.2(e), §2.3(b), §2.4): allowed
  only under a **Redistribution Rights Add-On or a separate written agreement**, "including compliance with
  attribution requirements". The contact is `sales@twelvedata.com`.
- **`market-price` is public and unauthenticated** (`PUBLIC_READONLY`, CORS `*`), so anyone on the internet
  could read the quotes through it, which is broader than "members".
- **Free tier data cannot be used for commercial purposes** (§2.3(l)); this platform has paid memberships.
- **Caching is limited to "timeframes specified in the Documentation"** (§2.3(g)); the function caches a
  quote for 5 minutes, up to 1 hour when stale. Check that against the Documentation for the chosen plan.
- **Exchange data can carry exchange fees, professional-subscriber rates and extra agreements** (§3.1).
- Data is "informational purposes only, not investment advice" (§8.3); show that disclaimer next to prices.

**Decision for the owner.** Either (a) get a written Redistribution licence from Twelve Data that covers
displaying quotes to your members (and ask whether it covers a public endpoint, or add sign-in to the
function first), then set the key; or (b) use a provider whose terms allow display on a members site; or
(c) leave it off. (c) is the safe default until the licence is confirmed. The live secret state and a real quote invocation were not verified in this pass. This is a reading
of a contract by an AI assistant, not legal advice; counsel should confirm (`docs/legal/COUNSEL_BRIEF.md`).
Already done: the cache and limits (`docs/fixes/2026-11-03-market-price-quota-protection.md`) and the
`as_of` time on `pulse.html` and `investment.html` (#1150).

## Held on purpose

| Function | Held because | Unlocks when |
|---|---|---|
| `graphify-ai-query`, `graphify-ai-ingest` | They send member content to Anthropic, which the privacy page does not disclose; cost is uncapped per member. The client pages (`graphify.html`, `intelligence.html`) now point at the right origin, so they will work the moment the functions deploy. | The privacy notice names Anthropic as a processor with its transfer basis, and a per-member daily limit exists. |
| `checkout` | Moves money. Double-gated in its own source (`payments_enabled` and `STRIPE_SECRET_KEY`), no client calls it yet, and the terms have no payment, refund or tax clauses. | Counsel has approved subscription/refund/consumer terms, `terms.html` carries them, and the owner flips `payments_enabled`. |
| `weekly-digest` | Sends email to members via Resend. Gated on `weekly_digest_enabled` and an owner caller, but there is no unsubscribe or marketing-consent path proven end to end. | Consent for "marketing communications" demonstrably controls sending, every email carries an unsubscribe, and the privacy notice names Resend. |
| `event-ingest` | Nothing calls it. | A client or job actually needs it. |

## Not a function, but gates the above

`payments_enabled`, `stripe_integration_enabled`, `weekly_digest_enabled`, `kyc_intake_enabled` and
`graphify_ai_enabled` are `false` in `public.platform_settings` (read-only live query, 2026-12-29).
The Life profile base, item and daily-entry flags are `true`; the people/contacts flag is `false`.
Do not flip these gates as part of a code change; each requires its documented product, privacy and owner approval.
