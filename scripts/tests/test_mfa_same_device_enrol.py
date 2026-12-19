"""Enrolling from a phone: a QR on the phone's own screen cannot be scanned, so
omega-mfa.js must offer an otpauth:// link and a Copy key button."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MFA = (ROOT / "omega-mfa.js").read_text(encoding="utf-8")
APP = (ROOT / "approvals.js").read_text(encoding="utf-8")


class SameDeviceEnrol(unittest.TestCase):
    def test_otpauth_link_only_for_real_otpauth_uri(self):
        self.assertIn("uri.indexOf('otpauth://') === 0", MFA)
        self.assertIn("Open in authenticator app", MFA)

    def test_copy_key_present(self):
        self.assertIn("'Copy key'", MFA)
        self.assertIn("navigator.clipboard.writeText", MFA)

    def test_dialog_points_at_the_real_location(self):
        self.assertNotIn("Account tab", APP)
        self.assertIn("Profile \\u2192 Security", APP)


if __name__ == "__main__":
    unittest.main()
