#!/usr/bin/env python3
"""Ensure account password entry points fail closed if the shared guard fails to load."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]


class PasswordGuardWiringTests(unittest.TestCase):
    def assert_guard_required_before_auth_write(self, page: str, assignment: str, write_call: str) -> None:
        source = (ROOT / page).read_text(encoding="utf-8")
        self.assertIn('<script src="/omega-password-guard.js"></script>', source)
        self.assertIn(assignment, source)
        missing_guard = source.index("if(!guard){", source.index(assignment))
        guard_check = source.index("guard.evaluate(", missing_guard)
        auth_write = source.index(write_call, guard_check)
        self.assertLess(missing_guard, guard_check)
        self.assertLess(guard_check, auth_write)
        self.assertIn("Password security checks are unavailable. Reload and try again.", source)

    def test_signup_requires_password_guard_before_auth_signup(self):
        self.assert_guard_required_before_auth_write(
            "account.html", "const guard = window.OmegaPasswordGuard;", "supabase.auth.signUp("
        )

    def test_recovery_requires_password_guard_before_auth_password_update(self):
        self.assert_guard_required_before_auth_write(
            "reset.html", "var guard = window.OmegaPasswordGuard;", "supabase.auth.updateUser("
        )


if __name__ == "__main__":
    unittest.main()
