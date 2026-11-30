# Asset provenance and byte-signature audit

**Tool:** `scripts/omega-asset-provenance-audit.py`  
**Test:** `scripts/tests/test_omega_asset_provenance_audit.py`  
**Mode:** local repository scan; read-only.

## What the report proves

For each recognized repository media asset, the tool records:
- Relative path, extension, inferred MIME type, byte size and SHA-256.
- Source-file references found by literal path/name search.
- Conservative file-signature result and detected MIME type.
- Explicit trust states: repository presence is known; rights, ownership and publication remain UNVERIFIED.

## Byte-signature result

- `MATCH`: a supported byte signature was detected and agrees with the extension-derived MIME type (including narrowly documented aliases).
- `MISMATCH`: a supported signature was detected but disagrees with the extension-derived MIME type.
- `UNDETERMINED`: the signature is unsupported, absent, or the extension has no reliable MIME mapping.

The recognizer covers common raster/vector image, audio, video, HDR/EXR/texture, and selected 3D formats. It is intentionally conservative; an undetermined file is not assumed valid or invalid.

## Important limitations

- A matching signature does not prove the file is safe, malware-free, authentic, licensed, owned by SYD OMEGA, or suitable for publication.
- A SHA-256 hash identifies exact bytes; it does not establish authorship or legal rights.
- The tool does not parse every codec/container or deeply validate media structure.
- A source reference is not proof that an asset is loaded or deployed.
- Supabase Storage objects and database-only catalog records are outside this repository scan.
- No upload, permission change, MIME allowlist, quarantine, or production mutation is performed.

## Storage hardening relevance

The audit can prioritize repository assets whose declared extension conflicts with recognizable bytes before any curated asset is uploaded. It is not a replacement for server-side byte-signature validation at the upload boundary. The KYC flow remains separate and closed until its dedicated validation, retention and compliance gates are satisfied.

## Run

```bash
python3 scripts/omega-asset-provenance-audit.py --root . --output /tmp/omega-assets.json
python3 -m unittest scripts/tests/test_omega_asset_provenance_audit.py -v
```
