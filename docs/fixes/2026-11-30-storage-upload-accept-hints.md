# Storage upload type hints — 2026-11-30

**Change:** explicit browser file-picker MIME hints on Marketing, Publishing, Marketplace, and KYC.  
**Verification:** `scripts/tests/test_storage_upload_contract.py`.  
**Security status:** UI-only improvement; server-side enforcement remains outstanding.

## Attachment pages

Marketing, Publishing, and Marketplace use `OmegaContentTasks.upload()` and the authenticated `content-ingest` registration path. Their file inputs now advertise only MIME types recognized by the current shared byte-signature detector:

- `image/jpeg`
- `image/png`
- `image/gif`
- `image/webp`
- `application/pdf`
- `text/plain`
- `audio/mpeg`
- `audio/wav`
- `application/ogg`
- `video/mp4`
- `video/webm`

The regression test ensures these UI hints remain a subset of the MIME values returned by `supabase/functions/_shared/content-validation.mjs`.

## KYC

The KYC file picker is narrowed to JPEG, PNG, and PDF. KYC remains on its dedicated direct Storage upload plus `submit_kyc` retention workflow; it is not silently moved into the general content registry.

**Important:** the KYC RPC currently checks the intake flag, authenticated owner path, object existence, consent, and member status. It does not inspect object bytes. The UI `accept` attribute is not a security control. KYC intake must remain closed until a server-side byte-signature check and the dedicated retention/deletion workflow are verified end-to-end.

## What this change does not do

- It does not set `uploads.allowed_mime_types`.
- It does not reject unknown binary signatures in `content-ingest`; the current function can register them as `application/octet-stream` with `UNRECOGNIZED_BINARY`.
- It does not add malware scanning or quarantine. Existing scan state remains `UNAVAILABLE`.
- It does not publish media, approve rights, or change delivery permissions.
- It does not create, upload, or delete any production Storage object.
- It does not change any bucket policy or database migration.

## Remaining owner-lane work

1. Define a server-enforced MIME/signature allowlist for the three governed attachment workflows.
2. Add KYC-specific server-side byte-signature validation before `submit_kyc` records a document.
3. Preserve private-by-default storage and the 50 MiB limit.
4. Add malware scanning/quarantine before any public delivery or AI ingestion.
5. Only after callsites and server validation are proven, apply the matching bucket-level allowlist through an approved migration/Storage configuration change.
6. Run controlled authenticated upload, registration, signed download, expiry, deletion, cleanup, and audit tests; do not use production member content as test data.


## Follow-up — server-side KYC validation (2026-12-08)

The KYC path remains separate from the general `storage_files` content registry, but it no longer relies on the browser's `accept` attribute or a direct client RPC. The profile page stages the file in the private `uploads` bucket and invokes authenticated `content-ingest` with `requested_content_type: kyc_identity_document`.

The server re-downloads the private object and enforces:

- JPEG, PNG or PDF byte signature only;
- extension and declared Storage MIME consistency;
- a 10 MiB KYC-specific limit;
- a fresh server-side `kyc_intake_enabled` check;
- the existing `submit_kyc` RPC using the caller's JWT and AAL2 session;
- verified cleanup for explicit rejection and replacement, while preserving an object when RPC outcome is uncertain.

The client performs AAL2 step-up before upload. The intake flag remains **false**. This source change is not yet deployed or live-verified. It does not provide malware scanning, legal clearance, or a licensed KYC/AML provider.
