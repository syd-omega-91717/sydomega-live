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
        rpc = source.index("sb.rpc('report_client_error'")
        session_guard = source.rfind("sb.auth.getSession()", 0, rpc)
        skip_guard = source.find("if (!session) return null;", session_guard, rpc)
        self.assertGreaterEqual(session_guard, 0)
        self.assertGreaterEqual(skip_guard, 0)
        self.assertIn("intentionally not exposed to anon", source)


if __name__ == "__main__":
    unittest.main()
