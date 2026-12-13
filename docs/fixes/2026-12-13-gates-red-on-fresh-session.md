### Local gates red on a fresh session: stale binding audit, build-order-dependent test (2026-12-13)

**Why.** `./scripts/ci-local.sh` on a fresh session ended `3 BLOCKING CHECK(S) FAILED (34 passed)`. Three distinct causes, only two of them in the repo:

1. `config/omega-page-js-binding-audit.json` was STALE: `omega-page-js-binding-audit.py --check` printed `STALE: ... run ... --write`. `main` carried `game-twelve-coins.html` (page_count 240 -> 241) without the snapshot being regenerated.
2. `scripts/tests/test_omega_platform_experience_v6.py:test_all_252_html_documents_are_accounted_for` globbed `ROOT.rglob("*.html")` and excluded `dist`/`build` but not `public/`, the gitignored `vercel-build.sh` output. Once `public/` existed (which gates 2v and 9b require) it failed `AssertionError: 259 != 10`. The test passed or failed on whether a build had run first.
3. Environmental, not a repo defect: the session clone was shallow (`omega-registry.py` refused, gate 2j) and the three `assets/large/**/*.mp4` LFS objects were pointer files, so `vercel-build.sh` correctly exited `VERCEL_BUILD=FAIL Git LFS pointer files would be deployed` (gates 2v, 9b).

**Fix.** Regenerated the binding audit with `--write` (diff reviewed: only the three count lines and one added page entry, `game-twelve-coins.html`, 6 controls). The v6 test now skips the top-level `public/` directory only (`parts[0] != "public"`), so a nested directory that happens to be named `public` is still counted. `git fetch --unshallow` and `git lfs pull` resolved cause 3 in the session; nothing to change in the repo.

**Verified.** `python3 -m unittest scripts.tests.test_omega_platform_experience_v6` -> `Ran 16 tests ... OK` with `public/` present. `bash scripts/ci-local.sh` -> `ALL 37 BLOCKING CHECKS PASSED`, exit 0 (before: 34 passed, 3 failed; after fixing only causes 1 and 3, the test in cause 2 surfaced, which is how it was found).

**Not done / not verified.** Cause 3 will recur in any new session: a shallow, LFS-less clone cannot pass gates 2j/2v/9b. Not changed, since the CI workflows already set `fetch-depth: 0`. This does not exercise production RLS or the live site.
