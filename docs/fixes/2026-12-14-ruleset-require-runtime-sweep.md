### Runtime sweep (all pages) added to the declarative main ruleset (2026-12-14)

**Why.** PR #1753 put the full-site browser sweep in CI, but a check that is not required cannot block a merge. The aggregate job `Runtime sweep (all pages)` runs on every PR (`capability-evidence.yml` has no path filter) and passed on its first runs.

**Fix.** `config/github-main-ruleset.json` lists `Runtime sweep (all pages)` in `required_status_checks`.

**Verified.** JSON parses; `python3 -m unittest scripts.tests.test_apply_github_main_ruleset` and `python3 scripts/workflow-contract.py` pass (output in the PR).

**Not done / not verified.** Nothing is enforced yet: the live ruleset changes only when the owner dispatches the "Activate GitHub Main Ruleset" workflow (manual, protected environment, `GH_REPO_ADMIN_TOKEN`). Until then merges are not blocked by the sweep. Once required, a red sweep blocks every PR, so a flaky page costs everyone a re-run.
