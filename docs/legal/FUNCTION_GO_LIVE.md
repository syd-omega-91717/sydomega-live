# Edge Functions: what is live, what is held, and what unlocks each

Provider inventory refreshed 2026-12-08T20:53:25.787Z: all 22 configured functions were ACTIVE. Thirteen functions whose deployed bundle SHA changed since the previous verified capture were re-fetched; every entrypoint matched the current repository source at commit `c341b80b3063c4005ec814f9f59c97968e1c5dc9`, and all additional dependency files returned for the re-fetched functions matched repository files. The other nine functions retained their previously verified deployed bundle SHA and unchanged repository entrypoint blob. Provider versions, `verify_jwt`, live SHA-256 and repository blob SHAs are recorded in `docs/runtime/supabase-edge-functions-live.json`. This is source-parity evidence, not runtime invocation, secret presence, or end-to-end behavior. Evidence for the historical findings referenced here is in `LEGAL_GAP_AUDIT.md`.

A function absent from `supabase/config.toml` never deploys, and merging a change to that file
deploys to production, so "go live" is always a reviewed PR that also updates
`config/omega-edge-function-auth.json` and `docs/runtime/supabase-edge-functions-live.json`
(`scripts/edge-function-auth-config-contract.py` fails if the three disagree).

## Provider inventory (22 ACTIVE; 21 source-matched, 1 pending redeploy; captured 2026-12-08)

All 22 names below match both `supabase/config.toml` and `config/omega-edge-function-auth.json`. The provider `verify_jwt` setting matches the auth registry for every function. Exact repository source parity is confirmed for 21 of the 22 functions, including every provider-returned dependency file; `content-ingest` is the exception (see below). A deployed function is not automatically a proven working business flow: secret presence, invocation results and downstream delivery still require separate tests.

**`content-ingest` pending redeploy:** its repository source (KYC byte validation, PR #1736) changed after this capture, so the provider's version 15 is an older build than the repo. It is recorded as pending redeploy in the runtime snapshot and has not been re-verified against the provider; refresh the capture after the main-merge deploy.

**Verification boundary:** 21 of the 22 provider entrypoints have exact source-parity evidence (all but `content-ingest`): 13 changed deployed fingerprints were re-fetched and compared byte-for-byte in this refresh; the remaining nine fingerprints are unchanged from the previous byte-for-byte verified capture, with unchanged repository entrypoint blobs. Shared dependencies returned by the re-fetched functions were also compared byte-for-byte. Source parity does not prove runtime request behavior, secret availability, quotas, or end-to-end workflows.

| Function | Provider version | `verify_jwt` | Auth mode | Source parity | Security boundary / purpose |
|---|---:|---:|---|---|---|
| `agent-execute` | 31 | true | `SUPABASE_JWT` | Exact entrypoint match | Requires a valid Supabase JWT; handler performs its own authorization. |
| `concierge` | 44 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `concierge-orchestrator` | 52 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `content-delivery` | 12 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated owner-only delivery endpoint. |
| `content-ingest` | 15 | true | `SUPABASE_JWT` | Pending redeploy (source ahead of provider) | Authenticated owner-only ingestion endpoint. |
| `evidence-graph` | 548 | false | `USER_SESSION` | Exact entrypoint match | Supabase server adapter enforces auth=user and handler requires userClaims.sub. |
| `growth-orchestrator` | 35 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `intel-feed` | 3 | false | `PUBLIC_READONLY` | Exact entrypoint match | Public GET-only Hacker News industry feed; no privileged database writes. |
| `market-price` | 4 | false | `PUBLIC_READONLY` | Exact entrypoint match | Public GET-only stock/ETF quote proxy; dormant (configured:false) until TWELVE_DATA_API_KEY is set; no privileged database access. |
| `notify-access` | 2 | false | `SHARED_SECRET` | Exact entrypoint match | Called by the database through pg_net, never by a member. Requires x-omega-webhook-secret to match the Vault secret notify_access_webhook_secret, read through the server-only RPC public.omega_notify_access_secret(); rejects any other caller with 401 (migration 20261025100000). |
| `omega-knowledge-embedding-worker` | 638 | false | `SHARED_SECRET` | Exact entrypoint match | Worker verifies OMEGA_PROVIDER_WORKER_SECRET in x-omega-worker-secret. |
| `omega-media-worker` | 728 | false | `SHARED_SECRET` | Exact entrypoint match | Supabase server adapter enforces auth=secret. |
| `omega-notification-worker` | 727 | false | `SHARED_SECRET` | Exact entrypoint match | Supabase server adapter enforces auth=secret. |
| `omega-provider-worker` | 549 | false | `SHARED_SECRET` | Exact entrypoint match | Worker verifies OMEGA_PROVIDER_WORKER_SECRET in x-omega-worker-secret. |
| `omega-runtime-gateway` | 732 | true | `SUPABASE_JWT` | Exact entrypoint match | User-authenticated governed runtime gateway. |
| `product-orchestrator` | 50 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated orchestration endpoint. |
| `rankings` | 32 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated member leaderboard; caller rank derives only from the verified JWT, body user_id is never trusted. |
| `secrets-health` | 39 | true | `SUPABASE_JWT` | Exact entrypoint match | Authenticated operational health endpoint. |
| `snapshot-leaderboard` | 34 | true | `SUPABASE_JWT` | Exact entrypoint match | Owner-only on-demand snapshot; the function re-checks profiles.is_owner. The service-key bearer path was removed before deploy (not timing-safe). |
| `stripe-webhook` | 31 | false | `STRIPE_SIGNATURE` | Exact entrypoint match | Webhook authenticates using Stripe's signed raw request body; Supabase JWT verification is not the webhook trust boundary. |
| `studio-canon` | 40 | true | `SUPABASE_JWT` | Exact entrypoint match | Owner-only delivery of unreleased Studios canon; the owner flag is re-checked server-side. |
| `studio-library` | 45 | true | `SUPABASE_JWT` | Exact entrypoint match | Owner-only delivery of the unreleased Studios library (scripts, design documents, catalog); the owner flag is re-checked server-side. |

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

`payments_enabled`, `tokens_enabled`, `weekly_digest_enabled`, `kyc_intake_enabled` and
`stripe_integration_enabled` are all `false` in `public.platform_settings` (read-only live query, 2026-11-10).
Do not flip any of them as part of a code change; flipping is the owner's decision, after the
unlock condition above is met.
