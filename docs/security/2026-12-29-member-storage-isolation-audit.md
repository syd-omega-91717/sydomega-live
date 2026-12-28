# Member-data isolation and Storage security audit — 2026-12-29

## Scope and method

Live Supabase project `ydqhzvvoyufiiqvzcjns` was inspected using PostgreSQL catalog queries, current RLS policy definitions, actual authenticated-role queries, Storage bucket metadata, and the repository's upload-validation contract.

The member-isolation tests used real existing Auth user identities only as JWT subjects, ran inside explicit transactions with `SET LOCAL ROLE authenticated`, and rolled back. No rows were inserted, updated, or deleted. User IDs, email addresses, file paths, and member content are intentionally omitted from this report.

## Results

### Authenticated member-to-member isolation

Two non-owner members were tested independently. Each could read exactly one profile (their own). When member A explicitly queried rows belonging to member B, visible row counts were zero for:

- `profiles`
- `ai_memory`
- `token_balances`
- `trophies`
- `notifications`
- `member_daily_entries`

This verifies the tested cross-member SELECT boundary for those tables under the authenticated role.

The positive own-data check also succeeded: one tested member could read their own AI-memory and token-balance rows. A second member could not read those rows.

### Life OS tables

The following RLS policies are present and bind access to `user_id = (SELECT auth.uid())`:

- `member_daily_entries`
- `member_goals`
- `member_people`
- `member_profile_items`

Existing insert/update feature flags remain part of their write checks. The live dataset currently has one daily-entry row and no rows in the other three tables. Therefore, their cross-member denial is structurally confirmed by policy inspection, but positive own-row CRUD testing remains pending until safe synthetic test data can be created in a disposable environment.

### Privileged owner access — HIGH PRIORITY

The platform-owner exception is broader than ordinary member isolation:

- A platform-owner JWT at AAL1 (without MFA) could read all 9 profile rows, all 16 AI-memory rows, all 20 notification rows, all 24 token-balance rows, and all 24 trophy rows in the live test.
- The `profiles` table contains sensitive columns including email, phone, birth date, profession, KYC document path, and Stripe customer identifier.
- `private.is_platform_owner()` permits this exception while `owner_mfa_required = false`.
- The owner MFA setting is currently false and the owner's MFA-factor query returned no enrolled factor rows.

This is a privileged administrative-access exception, not a cross-member bypass for ordinary members. It is nevertheless a material privacy risk if the owner credential is compromised.

**Do not turn on `owner_mfa_required` before the owner enrolls and verifies a supported MFA factor.** Doing so now could remove the current owner's administrative access. Required sequence: enroll MFA, verify an AAL2 session, enable the owner-MFA requirement, then re-run owner admin and member isolation tests.

Separately, the broad owner read access to `profiles` should be reviewed. Row-level security cannot hide sensitive columns from a role that is allowed to select the row. Consider moving high-sensitivity fields into a separately privileged table or using a narrowly scoped owner RPC after auditing every caller. Do not revoke profile columns until all owner/admin page dependencies are mapped.

### Restricted database resources

The authenticated role has no direct SELECT privilege on `public.conversations` or `public.messages`; the test query was denied at the privilege layer. Do not grant direct access to make a test pass. Verify the intended authenticated RPC path separately.

The three advisor findings for RLS-enabled tables without policies remain in private schemas:
- `omega_private.marketplace_listing_assets`
- `private.erasure_log`
- `private.erasure_policy`

Their no-policy state is intentional default-deny; no ordinary anon/authenticated table privileges were observed. Do not add broad policies.

## Storage audit

### Live bucket configuration

Before hardening, both buckets had zero objects and zero ownerless objects.

| Bucket | Visibility | Size limit | MIME restriction |
|---|---|---:|---|
| `uploads` | Private | 50 MiB | Previously unrestricted |
| `avatars` | Public-read | Previously unlimited | Previously unrestricted |

Storage RLS policies scope member uploads and deletes to a first path segment equal to the authenticated user ID. Private `uploads` reads also allow the platform-owner exception. The public avatar bucket is intentionally public-read; public bucket downloads bypass RLS, so private files must never be stored there.

### Applied production hardening

Supabase migration version `20261228231501` was applied successfully.

- `uploads` remains private and 50 MiB; its MIME allowlist now matches the server signature detector: JPEG, PNG, GIF, WebP, PDF, plain text, MP3, WAV, OGG, MP4 and WebM.
- `avatars` remains public-read but is capped at 5 MiB and restricted to JPEG, PNG, GIF and WebP.
- SVG, HTML and JavaScript are not allowed in the public avatar bucket.
- No Storage RLS policy, grant, object, or bucket visibility was changed.
- The migration contains postcondition checks and fails if the intended visibility or limits do not match.

The application upload helper's client-side size check is not treated as a security boundary. Supabase bucket limits are authoritative for size and declared MIME; the content-ingest function's byte-signature checks remain necessary because a declared MIME type can be forged.

### Storage test limitation

The live buckets contain no objects. The available Supabase connector exposes SQL and Edge Function operations but no Storage object upload/download operation. Consequently, an end-to-end test of two users uploading, listing, downloading, signing, overwriting and deleting synthetic files could not be run here without a separate Storage API test client. No production member file was created for testing.

The Storage RLS definitions were inspected, and the zero-object state was confirmed. Full object-operation tests remain a release gate, not a claimed pass.

### Malware scanning and KYC

- Malware scanning/quarantine is not evidenced as active. Do not treat file-signature validation as malware scanning; untrusted files must not be publicly delivered or sent to AI providers until a scan/quarantine workflow exists.
- `kyc_intake_enabled` remains false.
- The live `content-ingest` Edge Function is ACTIVE at version 18 with JWT verification enabled. Its deployed entrypoint matches the repository byte-for-byte, and its deployed `_shared/content-validation.mjs` dependency also matches `main` byte-for-byte. The live function includes the dedicated KYC byte-signature validation path.
- `kyc_intake_enabled` remains false, so KYC intake is not active. Keep it disabled until the end-to-end retention, deletion, MFA and provider prerequisites are verified.
- No KYC or public media feature was activated by this change.

## Repository changes

- `supabase/migrations/20261228231501_storage_upload_mime_allowlists_and_avatar_limit.sql`
- `scripts/tests/test_storage_upload_allowlists.py`
- This audit record.

## Release gates still open

1. Enroll and verify owner MFA, then enable `owner_mfa_required`.
2. Review owner access to sensitive profile fields and owner access to private uploads.
3. Run positive and negative CRUD tests for all four Life OS tables using disposable test identities and rollback/cleanup.
4. Run Storage API integration tests with synthetic files for allowed and rejected MIME, size boundaries, per-user upload/list/download/signed URL/delete, cross-user denial, overwrite denial, and expiry.
5. Add malware scanning/quarantine before any public media delivery or AI ingestion.
6. Keep KYC intake disabled until its dedicated deployed validation and deletion lifecycle is verified.

## Explicit non-claims

This audit does not claim that every table in the database has undergone exhaustive adversarial testing, that Storage file operations were exercised end-to-end, that malware scanning is active, or that owner MFA is enabled. It records only the live evidence and changes listed above.

## Expanded public-schema security inventory

A metadata-only scan of all public-schema tables containing member/owner identifiers or common personal-content fields found:

- 186 scoped tables in the scan.
- 0 without RLS enabled.
- 0 selectable by the `anon` role.
- 0 with no RLS policy.
- 64 without direct authenticated SELECT privilege (default-deny at the table privilege layer).

This is a structural inventory, not proof that every policy predicate is semantically correct. The live two-member tests above provide behavioral evidence for the named high-value tables; the remaining tables still require grouped, table-specific cross-member tests and mutation-denial tests.

## Storage path ownership predicate tests

Under an authenticated non-owner JWT, the actual `storage.foldername()` ownership predicate was evaluated for both `avatars` and `uploads` paths:

- Own first-folder segment: `true`.
- Other member's first-folder segment: `false`.

This confirms the path guard's identity comparison. It does not replace end-to-end Storage API tests against actual objects, which remain pending because both buckets are empty.
