### manga.html: a new page needs ten registrations, and CI finds them one failure at a time (2026-11-29)

**Why.** `manga.html` (a six-page adaptation of Episode 1 of THE TWELVE GATES) was pushed as one HTML file plus a `nav.js` entry. PR #1635 then failed CI three times, each time on a registration the page lacked, none of them a bug in the page itself:

1. `Validate production artifact`: `OMEGA PRODUCTION SURFACE: FAIL - manga.html: missing navigation/runtime shell hook` (`scripts/omega-production-surface-contract.py:77`).
2. `verify`: `ERROR shipped HTML has no canonical contract or alias declaration: manga.html` (`scripts/omega-page-contract-audit.py:82`).
3. `Static contract gates`: four gates, `page-world` (`unassigned pages: manga`), `page-count-claims` (`index.html stat row claims 239 SURFACES; the source says 240`), `csp-inline-ratchet` (`manga.html: scripts 0 -> 1`), `platform-experience-v6` (no archetype).
4. `verify` again, step `Audit tooling tests` (`unittest discover -s scripts/tests`): omega-morph head block, `page-cores`, `panel-eligibility`, plus pinned counts in `test_omega_domain_hub_workspaces.py` and the census in `OMEGA_SKILL_REGISTRY.md`.

Separately, once PR #1634 merged, `omega-value-layer.js` falls back to the dashboard's generic record (`PROOF: LIVE`, `THIS SURFACE: COMMAND`) for any page without its own entry, which would have made `manga.html` claim to be the dashboard (the same false claim #1634 fixed for `saga`; CLAUDE.md 8.1 class 9).

**Fix.** Registered `manga` in: the nav (`nav.js`, `<nav>` and `#omega-side` mount in the page), the four generated page-contract files (`config/omega-page-contract-bootstrap.json`, `omega-page-contracts.json` incl. `audit_summary`, `omega-page-hub-ownership.json`, `omega-page-review-tasks.json`), `config/page-world-overrides.json` (citadel, as `saga`), `config/page-character-manifest.json` (`media`), `config/page-cores.json` (media core), `config/omega-panel-eligibility.json`, `config/omega-value-layer.json` (a `PARTIAL` record), the omega-morph block, the two page-count claims (`index.html`, `README.md`), the registry census and two pinned counts. The page's script moved to `omega-manga.js` rather than raising the inline-script baseline.

**Verified.**
- `python3 scripts/contract-suite.py`: `100 gate(s), 0 failing`.
- `python3 -m unittest discover -s scripts/tests` (the exact CI step): `Ran 2478 tests ... OK (skipped=13)`; it was `FAILED (failures=8, errors=1)` before the registrations.
- `python3 scripts/audit.py`: 0 critical, 8 warnings (baseline).
- Real Chromium via `scripts/panel-census.js` (manga mounted as a panel in `life.html`, Supabase stubbed): `{"text":615,"nodes":134,"errors":0}`.

**Not done / not verified.**
- The generated page-contract files were **not** regenerated wholesale: a full `omega-page-contract-bootstrap.py --promote` also rewrites about 100 unrelated pages' rows, which is existing drift. Only `manga`'s rows (and counts) were added.
- The panel census measured `manga.html` mounted in a panel; the standalone page was never screenshotted, so the layout, the right-to-left mode and the vector art itself are **unseen**.
- The registry's `110 page(s) changed since they were measured` warning is existing and untouched.
- The art is simple vector silhouettes, not illustration; `PARTIAL` in the value-layer record says so.
- Episodes 2 to 4 (`unreleased_episodes` in `omega-saga.json`) are written but not wired to any page.
