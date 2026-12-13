### Edge snapshot drifted from live; schema snapshot verified identical (2026-12-13)

**Why.** After the authorized connector reached the canonical project, both committed provider snapshots were compared with live. Read-only queries and `list_edge_functions` on `ydqhzvvoyufiiqvzcjns`.

**Schema (`supabase/live-schema.json`, `_captured` 2026-11-22): no drift.** One fingerprint, `md5(string_agg(rel||':'||columns in attnum order, ',' order by rel))` over every table, view, materialized view, partitioned table and foreign table in `public`, computed from the committed JSON and from `pg_attribute` live: both `a62349978b0adab25286b38e42c6f143`; 297 relations, 2,810 columns on both sides. The snapshot's content is current. Its date label was left at 2026-11-22 on purpose: `EVIDENCE_MATRIX.md` is generated from it and quotes the date, and moving a label is not worth that churn when the content is proven identical. This checks column names and order only, not types, grants or policies.

**Edge functions (`docs/runtime/supabase-edge-functions-live.json`, captured 2026-12-08): drifted.** Live has 22 ACTIVE functions, the same set as the snapshot's 22 provider functions (five local-only functions remain absent, as recorded). Eleven differ in version and eight of those in the deployed bundle hash:
- version only: `concierge` 44->46, `secrets-health` 39->41, `studio-library` 45->49 (bundle hash equal);
- version and bundle hash: `content-delivery` 12->13, `content-ingest` 15->16, `evidence-graph` 548->549, `omega-knowledge-embedding-worker` 638->639, `omega-media-worker` 728->729, `omega-notification-worker` 727->728, `omega-provider-worker` 549->550, `omega-runtime-gateway` 732->733.
`verify_jwt` matched the snapshot for all 22.

**Fix.** None to the snapshots. A refresh needs a byte-for-byte comparison of each provider bundle with repository source, which `supabase-edge-capture.yml` does with the CLI and a token. That token is rejected by the provider ("does not have the necessary privileges", workflow runs 49016978446 and the Production Facts runs), and the proxy here blocks the provider's API hosts. Marking `source_parity` without that comparison would claim something unmeasured.

**Verified.** The two comparisons above, run live on 2026-12-13.

**Not done / not verified.** Source parity of the 8 changed bundles with repository source. Whether the deployed code is ahead of or behind `main` for them. The owner can fix the token (a Supabase personal access token from the account that owns the project, saved as the `SUPABASE_ACCESS_TOKEN` secret of the `supabase-production` environment) and run the `Supabase Edge Capture (read-only)` workflow on `main`; a person then lands its artifact in a normal PR.
