### Authority formula: one owner function, constants held to the canon, no new copies (2026-12-14)

**Why.** `AUTH = sqrt(A^3+B^3+C^3) x phi/e` was hand-rolled instead of read from one owner. `scripts/authority-formula-ratchet.py` counts `Math.sqrt(Math.pow(..,3)+Math.pow(` sites in root `.js`/`.html`: **102 sites in 83 files** (an earlier estimate of "12+ files" was wrong). The copies had already drifted: `elements.html:449` carried `APEX=27.8367457`, while the canon (`omega-canon.json` `structure.authority_apex`) and the true value are `27.836687` (off at the 5th decimal, ~2e-6 effect on thresholds). A rewrite of 83 files in one change is not reviewable and `OmegaCanon` could not be called synchronously before its JSON loaded.

**Fix.**
- `omega-canon.js`: added synchronous `OmegaCanon.authorityOf(a,b,c)`, the one implementation, falling back to the canon's own literals before the JSON has loaded.
- `scripts/authority-formula-ratchet.py` (registered in `scripts/contract-suite.py`, so CI and `ci-local.sh` both run it): counts per-file hand-rolled sites against `config/authority-formula-baseline.json` and fails on any new copy or any increase; `--update` refuses to raise a baseline, so it only ratchets down as copies migrate. It also holds phi/e/apex literals to the canon: a high-precision literal must be within 1e-9, and a rounded one is flagged only on a line that does the math. `omega-canon.js` is exempt as the owner.
- `elements.html:449`: `APEX=27.8367457` -> `27.836687`.
- `scripts/tests/test_authority_formula_ratchet.py`: 7 planted-violator tests.
- `OMEGA_SKILL_REGISTRY.md` regenerated (`omega-*.js` 3209 KB -> 3210 KB, from the `omega-canon.js` addition).

**Verified.** `python3 scripts/authority-formula-ratchet.py` PASSED (102 legacy sites in 83 files, constants match canon), `--help` exits 0. `python3 -m unittest scripts.tests.test_authority_formula_ratchet`: Ran 7, OK. `authorityOf` vs the hand formula over six inputs: max abs difference 0; `authorityOf(9,9,9)` = 27.836687. `node scripts/verify-runtime.js` PASS (18 pages); `--pages elements.html,levels.html,ladder.html,profile.html` PASS (4 pages). `bash scripts/ci-local.sh`: ALL 37 BLOCKING CHECKS PASSED.

**Not done / not verified.** The 102 existing copies are not migrated to `OmegaCanon.authorityOf`; they are frozen by the ratchet and lower it as they move. `elements.html:378` (`APEX=Math.sqrt(243)`) is a separate use and was not touched. The `elements.html` threshold change was not compared against a production render.
