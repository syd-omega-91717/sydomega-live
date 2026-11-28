"""The Git LFS lane is narrow, and a pointer file can never ship silently.

scripts/vercel-build.sh copies media into public/ by extension. If a build host did not fetch LFS objects, it would copy a text
pointer under the real filename and report success. scripts/lfs-pointer-guard.py turns that into a failed build. These tests pin:
the guard's behaviour (a planted pointer fails, ordinary files pass), where the build calls it, and that .gitattributes sends
nothing but assets/large/ media through LFS (so no existing file changes and a README beside the media stays plain text).
"""
import os
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GUARD = os.path.join(ROOT, "scripts", "lfs-pointer-guard.py")
POINTER = "version https://git-lfs.github.com/spec/v1\noid sha256:" + "a" * 64 + "\nsize 1234567\n"


def run_guard(*args):
    return subprocess.run([sys.executable, GUARD, *args], capture_output=True, text=True, cwd=ROOT)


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
