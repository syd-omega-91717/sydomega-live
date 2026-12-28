"""Signed-out clients must not call authenticated-only Supabase RPCs."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class SignedOutRpcGuards(unittest.TestCase):
    def test_platform_flags_skip_rpc_without_a_member_session(self):
        source = read("omega-flags.js")
        self.assertIn("sb.auth.getSession()", source)
        self.assertIn("if (!session) return resolve(false);", source)
        self.assertLess(source.index("sb.auth.getSession()"), source.index("sb.rpc('get_platform_flag'"))

    def test_owner_waiting_chip_checks_session_and_owner_before_profiles_count(self):
        source = read("omega-owner-deck.js")
        start = source.index("function waitingChip")
        end = source.index("/* Security checklist", start)
        chip = source[start:end]
        self.assertIn("sb.auth.getSession()", chip)
        self.assertIn("me.data.is_owner !== true", chip)
        self.assertLess(chip.index("sb.auth.getSession()"), chip.index("select('id', { count: 'exact', head: true })"))

    def test_client_error_reporting_skips_signed_out_sessions(self):
        source = read("bg.js")
        start = source.index("CLIENT ERROR MONITORING")
        end = source.index("SILENT-WRITE GUARD", start)
        reporter = source[start:end]
        self.assertIn("sb.auth.getSession()", reporter)
        self.assertIn("if (!session) return null;", reporter)
        self.assertIn("intentionally not exposed to anon", reporter)
        self.assertLess(reporter.index("sb.auth.getSession()"), reporter.index("sb.rpc('report_client_error'"))


if __name__ == "__main__":
    unittest.main()
