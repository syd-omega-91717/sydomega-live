# Browser regression workflow integration handoff

**Status:** runner and repository tests authored; workflow integration awaits the workflow owner.  
**Related:** issue #1658, PR #1665.  
**Boundary:** `.github/workflows/browser-release-evidence.yml` is in the Claude Code ownership lane. This document is a precise handoff, not permission for another agent to edit that workflow.

## What is ready

- `scripts/run-browser-regressions.py` enables all eight opt-in browser flags and `OMEGA_REQUIRE_BROWSER=1`.
- It preflights Node.js, Playwright Chromium, and the shared local Supabase browser harness.
- It runs complete unittest discovery: `python3 -m unittest discover -s scripts/tests -v`.
- A missing browser, Playwright package, or harness fails before tests; known browser verifiers also fail closed when they cannot launch.
- `README.md` now explains the browser assurance boundary in public-facing language.

## Required workflow integration

Update the existing Browser Accessibility and Performance Evidence workflow in the owning lane:

1. Preserve its current production Playwright suite and Cloudflare exact-SHA gate.
2. Add a separate Python browser-regression job (do not place the long suite in fast PR CI).
3. Trigger it for relevant pull-request changes to browser/runtime/page surfaces, relevant pushes to `main`, the existing weekly schedule, and manual dispatch.
4. Install the repository-supported Python version and the same pinned Node/Playwright versions already used by the workflow.
5. Install Chromium with system dependencies before running the new runner.
6. Run `python3 scripts/run-browser-regressions.py` with the repository checkout as the working directory.
7. Preserve stdout/stderr as a workflow artifact even on failure; also upload any `playwright-report` or `test-results` directories if a verifier produces them.
8. Keep the HiDPI duration visible as a separate named step or job so its runtime is measurable and does not delay fast CI.
9. Do not use `continue-on-error`, ignore exit codes, or convert skips to success.
10. Do not make this new job a required merge check until two consecutive clean browser runs establish stable runtime and coverage.

## Evidence and limits

The runner uses the repository's local Supabase test stub and local source files; it does not mutate production data or prove live provider integrations. Production HTTP/release checks remain separate. The browser suite is engineering evidence only.

## Completion criteria

- All 22 currently identified browser-oriented unittest cases execute in Chromium.
- No browser-related test is skipped or reported successful without a real browser.
- PR, main, weekly, and manual triggers execute the job as specified.
- Logs and browser diagnostics are retained on success and failure.
- Two consecutive clean runs are recorded before the job is promoted to a required check.
