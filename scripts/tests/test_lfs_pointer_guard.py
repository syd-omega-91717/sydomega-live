"""The Git LFS lane is narrow, and a pointer file can never ship silently.

scripts/vercel-build.sh copies media into public/ by extension. If a build host did not fetch LFS objects, it would copy a text
pointer under the real filename and report success. scripts/lfs-pointer-guard.py turns that into a failed build. These tests pin:
the guard's behaviour (a planted pointer fails, ordinary files pass), where the build calls it, and that .gitattributes sends
nothing but assets/large/ media through LFS (so no existing file changes and a README beside the media stays plain text).
"""
import os
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GUARD = os.path.join(ROOT, "scripts", "lfs-pointer-guard.py")
POINTER = "version https://git-lfs.github.com/spec/v1\noid sha256:" + "a" * 64 + "\nsize 1234567\n"


SCRUB = ("CF_PAGES", "CF_PAGES_BRANCH", "VERCEL", "VERCEL_ENV", "OMEGA_LFS_POINTERS_OK")


def clean_env(**extra):
    """The environment with every deploy marker and the tolerance flag removed, then `extra` added: tests must not depend on the host's."""
    env = {k: v for k, v in os.environ.items() if k not in SCRUB}
    env.update(extra)
    return env


def run_guard(*args, **env):
    return subprocess.run([sys.executable, GUARD, *args], capture_output=True, text=True, cwd=ROOT, env=clean_env(**env))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return fh.read()


class GuardBehaviour(unittest.TestCase):
    def test_planted_pointer_fails_and_is_named(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "assets", "large"))
            with open(os.path.join(d, "assets", "large", "clip.mp4"), "w") as fh:
                fh.write(POINTER)
            r = run_guard(d)
            self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
            self.assertIn("clip.mp4", r.stdout)
            self.assertIn("1234567", r.stdout)  # the size from the pointer is shown to help the reader

    def test_windows_line_endings_are_still_a_pointer(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "clip.mp4"), "wb") as fh:
                fh.write(POINTER.replace("\n", "\r\n").encode())
            self.assertEqual(run_guard(d).returncode, 1)

    def test_ordinary_files_pass(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "page.html"), "w") as fh:
                fh.write("<!doctype html><title>x</title>")
            with open(os.path.join(d, "video.mp4"), "wb") as fh:
                fh.write(b"\x00\x00\x00\x18ftypmp42" + os.urandom(4096))  # real-looking binary, larger than a pointer
            with open(os.path.join(d, "note.txt"), "w") as fh:
                fh.write("version 2 of the notes\nnot a pointer\n")  # starts with 'version' but is not the LFS header
            r = run_guard(d)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_a_large_file_that_begins_like_a_pointer_is_not_one(self):
        # Real pointers are ~130 bytes. A big file that merely starts with the header is real data, not a pointer.
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "big.bin"), "w") as fh:
                fh.write(POINTER + "x" * 5000)
            self.assertEqual(run_guard(d).returncode, 0)

    def test_missing_directory_is_not_a_silent_pass(self):
        r = run_guard("/nonexistent-dir-for-lfs-guard-test")
        self.assertEqual(r.returncode, 2, r.stdout + r.stderr)

    def test_help_exits_zero(self):
        r = run_guard("--help")
        self.assertEqual(r.returncode, 0)
        self.assertIn("LFS", r.stdout)


def planted(d):
    with open(os.path.join(d, "clip.mp4"), "w") as fh:
        fh.write(POINTER)


class Tolerance(unittest.TestCase):
    """Validation-only CI may tolerate pointers (it does not fetch LFS, to save bandwidth); a deploy build never may."""

    def test_flag_on_a_validation_job_warns_loudly_and_passes(self):
        with tempfile.TemporaryDirectory() as d:
            planted(d)
            r = run_guard(d, OMEGA_LFS_POINTERS_OK="1")
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertIn("WARN", r.stdout)
            self.assertIn("clip.mp4", r.stdout, "the tolerated file must still be named")

    def test_without_the_flag_the_same_pointer_fails(self):
        with tempfile.TemporaryDirectory() as d:
            planted(d)
            self.assertEqual(run_guard(d).returncode, 1)

    def test_the_flag_is_ignored_on_every_deploy_marker(self):
        for marker in ("CF_PAGES", "CF_PAGES_BRANCH", "VERCEL", "VERCEL_ENV"):
            with tempfile.TemporaryDirectory() as d:
                planted(d)
                r = run_guard(d, OMEGA_LFS_POINTERS_OK="1", **{marker: "1"})
                self.assertEqual(r.returncode, 1, "%s must make the flag inert: %s" % (marker, r.stdout))
                self.assertIn("ignored on a deploy build", r.stdout)

    def test_only_the_exact_value_one_enables_it(self):
        for value in ("0", "true", "yes", ""):
            with tempfile.TemporaryDirectory() as d:
                planted(d)
                self.assertEqual(run_guard(d, OMEGA_LFS_POINTERS_OK=value).returncode, 1, repr(value))

    def test_flag_with_no_pointers_is_a_plain_pass(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "page.html"), "w") as fh:
                fh.write("<!doctype html><title>x</title>")
            r = run_guard(d, OMEGA_LFS_POINTERS_OK="1")
            self.assertEqual(r.returncode, 0)
            self.assertIn("PASS", r.stdout)


WORKFLOWS = os.path.join(ROOT, ".github", "workflows")
# Build the artifact and THROW IT AWAY: may tolerate pointers (they do not fetch LFS, to save bandwidth).
VALIDATION_ONLY = {"lighthouse-audit.yml", "omega-enterprise-gate.yml", "omega-release-readiness.yml",
                   "repository-integrity.yml", "vercel-production.yml"}
# Build the artifact and DEPLOY IT: must stay strict and fetch the real files.
DEPLOYING = {"cloudflare-pages.yml", "omega-static-failover.yml"}
# Strict artifact validation: fetch real media and fail on LFS pointers, but do
# not publish a production deployment from this workflow.
STRICT_VALIDATION = {"pr-preview-browser-evidence.yml"}


def workflow_texts():
    for name in sorted(os.listdir(WORKFLOWS)):
        if name.endswith((".yml", ".yaml")):
            yield name, read(".github/workflows/" + name)


class WorkflowPolicy(unittest.TestCase):
    def test_every_workflow_that_runs_the_build_is_classified(self):
        # A new workflow that builds must be put in one list on purpose; the default is not "tolerate".
        for name, text in workflow_texts():
            if "scripts/vercel-build.sh" in text and name not in VALIDATION_ONLY | DEPLOYING | STRICT_VALIDATION:
                self.fail("%s runs the build but is not classified validation-only or deploying in this test" % name)

    def test_the_flag_appears_in_the_validation_only_workflows_and_nowhere_else(self):
        for name, text in workflow_texts():
            has = "OMEGA_LFS_POINTERS_OK" in text
            if name in VALIDATION_ONLY:
                self.assertTrue(has, name + " only validates its build and must set the tolerance flag")
            else:
                self.assertFalse(has, name + " must not set OMEGA_LFS_POINTERS_OK")

    def test_strict_build_workflows_fetch_the_real_files(self):
        for name in DEPLOYING | STRICT_VALIDATION:
            text = read(".github/workflows/" + name)
            checkout = re.search(
                r"uses:\s*actions/checkout@[0-9a-f]{40}[^\n]*\n(?P<step>(?:\s+.*\n){1,8})",
                text,
            )
            self.assertIsNotNone(checkout, name + " must use a pinned checkout action")
            self.assertRegex(
                checkout.group("step"),
                r"(?m)^\s+lfs:\s*true\s*$",
                name + " must fetch real media rather than tolerate LFS pointers",
            )

    def test_in_vercel_production_the_flag_is_only_on_the_two_validation_steps(self):
        # Two steps build and throw the output away: the Validate job's "Build artifact", and the postponed-promotion live
        # check (it builds only to list HTML routes to compare with the live site). Every step that DEPLOYS must stay strict.
        text = read(".github/workflows/vercel-production.yml")
        steps = re.split(r"\n      - name: ", text)[1:]
        have = {s.split("\n", 1)[0].strip() for s in steps if "OMEGA_LFS_POINTERS_OK" in s}
        self.assertEqual(have, {"Build artifact", "Live site serves this commit and every built route (Cloudflare Pages)"})
        for s in steps:
            title = s.split("\n", 1)[0]
            if re.search(r"deploy|immutable|promot", title, re.I):
                self.assertNotIn("OMEGA_LFS_POINTERS_OK", s, "a deploy step must stay strict: " + title)


class Wiring(unittest.TestCase):
    def test_build_runs_the_guard_after_the_copy_step_and_fails_the_build(self):
        sh = read("scripts/vercel-build.sh")
        copy_at = sh.index('cp -f "$file" "$target"')
        guard_at = sh.index("scripts/lfs-pointer-guard.py")
        self.assertGreater(guard_at, copy_at, "the guard must run after media is copied into public/")
        line = [l for l in sh.splitlines() if "lfs-pointer-guard.py" in l and not l.lstrip().startswith("#")][0]
        self.assertIn("exit 1", line, "a guard failure must fail the build, not warn")

    def test_nothing_is_tracked_by_lfs_outside_assets_large(self):
        rules = [l for l in read(".gitattributes").splitlines() if "filter=lfs" in l and not l.lstrip().startswith("#")]
        self.assertTrue(rules, "the LFS lane is declared")
        for rule in rules:
            pattern = rule.split()[0]
            self.assertTrue(pattern.startswith("assets/large/"), "LFS rule outside the lane: " + rule)
            self.assertFalse(pattern.endswith("**") or pattern.endswith("/*"),
                             "a directory-wide LFS rule would turn a README into a pointer: " + rule)


if __name__ == "__main__":
    unittest.main()
