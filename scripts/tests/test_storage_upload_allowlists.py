from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
MIGRATION = ROOT / "supabase/migrations/20261228231501_storage_upload_mime_allowlists_and_avatar_limit.sql"


class StorageUploadAllowlistTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sql = MIGRATION.read_text(encoding="utf-8").lower()

    def test_private_upload_bucket_keeps_50_mib_limit(self):
        self.assertIn("where id = 'uploads'", self.sql)
        self.assertIn("uploads_limit is distinct from 52428800", self.sql)
        self.assertIn("uploads_bucket_must_remain_private", self.sql)
        self.assertIn("uploads_public is distinct from false", self.sql)

    def test_upload_bucket_allowlist_matches_server_signature_detector(self):
        for mime in (
            "image/jpeg", "image/png", "image/gif", "image/webp",
            "application/pdf", "text/plain", "audio/mpeg", "audio/wav",
            "application/ogg", "video/mp4", "video/webm",
        ):
            with self.subTest(mime=mime):
                self.assertIn(f"'{mime}'", self.sql)

    def test_avatar_bucket_is_public_only_for_raster_images_and_limited_to_5_mib(self):
        self.assertIn("avatars_limit is distinct from 5242880", self.sql)
        self.assertIn("avatars_public is distinct from true", self.sql)
        for mime in ("image/jpeg", "image/png", "image/gif", "image/webp"):
            with self.subTest(mime=mime):
                self.assertIn(f"'{mime}'", self.sql)
        for forbidden in ("image/svg+xml", "text/html", "application/javascript"):
            with self.subTest(forbidden=forbidden):
                self.assertNotIn(forbidden, self.sql)

    def test_migration_does_not_weaken_storage_rls_or_change_bucket_visibility(self):
        self.assertNotIn("create policy", self.sql)
        self.assertNotIn("drop policy", self.sql)
        self.assertNotIn("set public = false", self.sql)
        self.assertNotIn("set public = true", self.sql)

    def test_migration_contains_fail_closed_postconditions(self):
        for guard in (
            "uploads_mime_allowlist_mismatch",
            "avatars_mime_allowlist_mismatch",
            "uploads_size_limit_mismatch",
            "avatars_size_limit_mismatch",
        ):
            with self.subTest(guard=guard):
                self.assertIn(guard, self.sql)


if __name__ == "__main__":
    unittest.main()
