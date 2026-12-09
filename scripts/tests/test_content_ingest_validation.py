from pathlib import Path
import shutil
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[2]
FUNCTION = ROOT / "supabase/functions/content-ingest/index.ts"
DELIVERY = ROOT / "supabase/functions/content-delivery/index.ts"
HELPER = ROOT / "supabase/functions/_shared/content-validation.mjs"
NODE_TEST = ROOT / "scripts/tests/content-validation.test.mjs"


class ContentIngestValidationTests(unittest.TestCase):
    def test_ingest_downloads_and_validates_actual_object_bytes(self):
        source = FUNCTION.read_text(encoding="utf-8")
        self.assertIn('from "../_shared/content-validation.mjs"', source)
        self.assertIn("storage.download(path)", source)
        self.assertIn("assertUploadSize(objectBlob.size)", source)
        self.assertIn("detectMime(bytes)", source)
        self.assertIn("assertSupportedMime(mimeType)", source)
        self.assertIn("sha256Hex(bytes)", source)
        self.assertIn("bytes.byteLength !== sizeBytes", source)

    def test_persisted_metadata_uses_detected_type_and_checksum(self):
        source = FUNCTION.read_text(encoding="utf-8")
        self.assertIn("mime_type: mimeType", source)
        self.assertIn("size_bytes: sizeBytes", source)
        self.assertIn("checksum,", source)
        self.assertIn("declared_mime_type: declaredMimeType", source)
        self.assertIn('scan_state: "UNAVAILABLE"', source)
        self.assertIn('rights_state: "UNVERIFIED"', source)
        self.assertNotIn("checksum: null", source)

    def test_kyc_branch_has_a_separate_server_side_signature_and_retention_contract(self):
        source = FUNCTION.read_text(encoding="utf-8")
        self.assertIn('body?.requested_content_type === "kyc_identity_document"', source)
        self.assertIn("const KYC_MALWARE_SCAN_PIPELINE_AVAILABLE = false", source)
        self.assertIn("scanGate.data !== true || !KYC_MALWARE_SCAN_PIPELINE_AVAILABLE", source)
        helper = HELPER.read_text(encoding="utf-8")
        self.assertIn("assertKycDocument(kycBytes, declaredKycMime, objectName)", source)
        self.assertIn("MAX_KYC_UPLOAD_BYTES = 10 * 1024 * 1024", helper)
        self.assertIn("KYC_ALLOWED_MIME_TYPES = Object.freeze([", helper)
        for mime in ("image/jpeg", "image/png", "application/pdf"):
            self.assertIn(f'"{mime}"', helper)
        self.assertIn("detectMime(bytes)", helper)
        self.assertIn("declaredMime !== mimeType", helper)
        self.assertIn("KYC_EXTENSIONS", helper)
        self.assertIn('caller.rpc("get_platform_flag"', source)
        self.assertIn('admin.rpc("submit_kyc_from_ingest"', source)
        self.assertNotIn('caller.rpc("submit_kyc"', source)
        self.assertIn("KYC_MALWARE_SCAN_PIPELINE_AVAILABLE = false", source)
        self.assertIn('p_key: "kyc_document_scan_enabled"', source)
        self.assertIn('p_key: "kyc_provider_approved"', source)
        self.assertIn("removeAndConfirm(path, folder, objectName)", source)
        self.assertIn('"KYC_REJECTED_UPLOAD_CLEANUP_UNCONFIRMED"', source)
        self.assertIn('"KYC_REPLACED_DOCUMENT_CLEANUP_UNCONFIRMED"', source)
        self.assertIn('replaced_cleanup_state: replacedCleanupState', source)

    def test_kyc_rpc_uses_the_service_role_bridge_after_verifying_the_callers_jwt(self):
        source = FUNCTION.read_text(encoding="utf-8")
        kyc = source[source.index('body?.requested_content_type === "kyc_identity_document"'):]
        kyc = kyc[:kyc.index("// Never trust client-supplied size or MIME.")]
        self.assertIn('caller.rpc("get_platform_flag"', kyc)
        self.assertIn('admin.rpc("submit_kyc_from_ingest"', kyc)
        self.assertNotIn('caller.rpc("submit_kyc"', kyc)
        self.assertIn("ctx.jwtClaims", kyc)
        self.assertIn("claims.sub !== userId", kyc)
        self.assertIn('claims.aal !== "aal2"', kyc)
        self.assertIn('if (intake.data !== true)', kyc)
        self.assertIn('p_key: "kyc_document_scan_enabled"', kyc)
        self.assertIn('p_key: "kyc_provider_approved"', kyc)
        self.assertIn("KYC_MALWARE_SCAN_PIPELINE_AVAILABLE = false", source)
        self.assertLess(kyc.index('caller.rpc("get_platform_flag"'), kyc.index("storage.download(path)"))
        self.assertIn("const listedKycSize = Number(object.metadata?.size)", kyc)
        self.assertLess(kyc.index("listedKycSize"), kyc.index("storage.download(path)"))
        self.assertLess(kyc.index('claims.aal !== "aal2"'), kyc.index("storage.download(path)"))
        self.assertLess(kyc.index("assertKycDocument(kycBytes"), kyc.index('admin.rpc("submit_kyc_from_ingest"'))
        self.assertIn("kycBlob.size > MAX_KYC_UPLOAD_BYTES", kyc)

    def test_service_role_bridge_migration_revokes_the_legacy_member_rpc(self):
        migration = (ROOT / "supabase/migrations/20261208204900_kyc_ingest_only_rpc.sql").read_text(encoding="utf-8")
        self.assertIn("drop function if exists public.submit_kyc(text, boolean)", migration)
        # The effective PostgREST role, not JWT payload text: opaque sb_secret keys are not JWTs.
        self.assertIn("if current_user <> 'service_role'", migration)
        self.assertNotIn("auth.jwt()", migration)
        self.assertIn("security invoker", migration)
        self.assertNotIn("security definer", migration)
        self.assertIn("grant usage on schema private to service_role", migration)
        self.assertIn("grant select (id, kyc_status, kyc_doc_path, access_approved, is_owner)", migration)
        self.assertIn("grant update (kyc_status, kyc_doc_path", migration)
        self.assertIn("revoke execute on function public.submit_kyc_from_ingest", migration)
        self.assertIn("to service_role", migration)
        self.assertIn("from public, anon, authenticated", migration)

    def test_supabase_server_wrapper_uses_secret_key_safe_admin_client(self):
        source = FUNCTION.read_text(encoding="utf-8")
        self.assertIn('import { withSupabase } from "npm:@supabase/server@1.10.0";', source)
        self.assertIn('withSupabase({ auth: "user" }', source)
        self.assertIn("const caller = ctx.supabase;", source)
        self.assertIn("const admin = ctx.supabaseAdmin;", source)
        self.assertIn("ctx.jwtClaims", source)
        self.assertNotIn("requestJwtClaims", source)
        self.assertNotIn("callerClient(", source)
        self.assertNotIn("createClient(", source)
        self.assertNotIn("secretKey()", source)
        self.assertIn('req.method === "OPTIONS"', source)

    def test_private_content_delivery_forces_attachment_download(self):
        source = DELIVERY.read_text(encoding="utf-8")
        self.assertIn(".createSignedUrl(file.storage_path, 900, { download: true })", source)
        self.assertIn('delivery: "signed_attachment"', source)
        self.assertIn('delivery_state: "SIGNED_ATTACHMENT"', source)
        self.assertNotIn(".getPublicUrl(", source)

    def test_unknown_binary_is_not_promoted_to_a_claimed_mime_type(self):
        helper = HELPER.read_text(encoding="utf-8")
        function = FUNCTION.read_text(encoding="utf-8")
        self.assertIn('return "application/octet-stream"', helper)
        self.assertIn("UNRECOGNIZED_BINARY", function)
        self.assertIn('"unsupported_file_type"', function)
        self.assertIn("ALLOWED_UPLOAD_MIME_TYPES", helper)
        self.assertNotIn("malware_scan_passed", function)

    @unittest.skipIf(shutil.which("node") is None, "node not available")
    def test_signature_and_hash_unit_suite(self):
        result = subprocess.run(
            ["node", "--test", str(NODE_TEST)],
            cwd=ROOT,
            text=True,
            capture_output=True,
            timeout=30,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
