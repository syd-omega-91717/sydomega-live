# Supabase live inventory — 2026-12-02

**Project:** `sydomega`  
**Project ref:** `ydqhzvvoyufiiqvzcjns`  
**Region:** `ap-southeast-1`  
**Provider status:** `ACTIVE_HEALTHY`  
**PostgreSQL:** `17.6.1.164` (engine 17)  
**Evidence source:** connected Supabase project inventory, read-only SQL, migration inventory, Edge Function inventory and Supabase issue checks.  
**Capture date:** 2026-12-02

This is a point-in-time evidence record. It does not certify every user journey or every integration.

## Database inventory

A read-only catalog query against the live project returned:

| Measure | Observed value |
|---|---:|
| Public base tables | 288 |
| Public base tables with RLS enabled | 288 |
| Public RLS policies | 436 |
| RLS-enabled public tables with no policies | 0 |
| Public-schema functions | 202 |
| Applied migration records | 443 |
| Latest applied migration | `20261126202613` — `omega_dashboard_public_metrics_20261126` |

The three Supabase informational `rls_enabled_no_policy` findings refer to internal tables outside the public schema:

- `omega_private.marketplace_listing_assets`
- `private.erasure_log`
- `private.erasure_policy`

A direct privilege inspection showed only the `postgres` grantee for those tables; no `anon`, `authenticated`, or `service_role` table grant was present. RLS remains enabled and no permissive policy was added. These tables retain deny-by-default behavior.

## Edge Function inventory

| Measure | Observed value |
|---|---:|
| Configured provider functions | 22 |
| Active provider functions | 22 |
| Non-active provider functions | 0 |
| Functions with platform `verify_jwt=false` | 9 |

The nine `verify_jwt=false` functions are:

- `evidence-graph`
- `intel-feed`
- `market-price`
- `notify-access`
- `omega-knowledge-embedding-worker`
- `omega-media-worker`
- `omega-notification-worker`
- `omega-provider-worker`
- `stripe-webhook`

This setting is not interpreted by itself as public access. Their request boundaries are application-specific: authenticated-user middleware, server-secret middleware, worker shared-secret checks, Vault-backed webhook authentication, Stripe signature verification, or intentionally public read-only behavior. Keep the repository auth registry and CI contract tests authoritative for changes to this list.

## Supabase issue checks

| Check | Live result |
|---|---|
| Health | Complete; 0 findings |
| Security | Complete; 1 warning and 3 informational findings |
| Performance | Complete; unused-index advisory findings |

The remaining security warning is `auth_leaked_password_protection`. The organization currently reports the Free plan. The existing browser-side HIBP k-anonymity guard is a compensating control, not a provider-level equivalent; do not mark the provider warning resolved until the Auth setting is enabled and the live advisor confirms it.

The three RLS/no-policy findings are the internal tables described above. Their lack of client-facing table grants was verified directly; do not add broad policies to silence the linter.

A direct `pg_stat_user_indexes` snapshot counted 1,013 indexes, 400 non-unique indexes with `idx_scan=0`, and approximately 17 MB total index size. These statistics are workload- and reset-window-dependent. No index was dropped. Review candidates against constraints, query plans, write cost, retention window and representative workload before proposing a migration.

## Release linkage

At capture time, PR #1697 was validating the provider snapshot contract against the 22-active / 0-pending / 5-local-only inventory. The PR's Cloudflare Pages preview had succeeded. Its GitHub check snapshot showed 22 successful checks, 3 queued security-analysis checks (CodeQL, Semgrep OSS and Trivy), and the Supabase Preview check skipped because the PR had no associated Supabase preview branch. PR #1697 was still open and unmerged at the time of capture.

This evidence file does not change production state, credentials, Auth configuration, database schema or deployed Edge Functions.

## Revalidation

Refresh this inventory after material schema, policy, migration, function or provider changes. Do not copy these counts forward as current evidence without a new live capture.
