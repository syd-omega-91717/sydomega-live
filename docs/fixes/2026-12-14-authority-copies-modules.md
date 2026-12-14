### Authority formula: four modules call OmegaCanon.authorityOf instead of 12 hand-rolled copies (2026-12-14)

**Why.** After #1756 added `OmegaCanon.authorityOf`, the ratchet froze 102 hand-rolled `sqrt(A^3+B^3+C^3) x phi/e` sites. Twelve of them sat in four modules every page loads through `bg.js`: `omega-copilot.js` (4), `omega-intelligence.js` (3), `omega-workflow.js` (3), `omega-ai.js` (2). Each carried its own `PHI`/`EU` literals.

**Fix.** Each module gets one `authOf(a,b,c)` helper at the top of its IIFE that calls `OmegaCanon.authorityOf` when the canon has loaded, and keeps one inline fallback for the pre-load window (the modules are defer-loaded, so the canon is not guaranteed present at first call). All 12 call sites now call `authOf`. Baseline lowered 102 -> 94 sites with `authority-formula-ratchet.py --update` (it refuses to raise). `OMEGA_SKILL_REGISTRY.md` regenerated.

**Verified.** Old inline formula vs the new helper path over five inputs, including string inputs: max abs difference 0. `node --check` on all four files. `bash scripts/ci-local.sh`: ALL 37 BLOCKING CHECKS PASSED. `python3 scripts/authority-formula-ratchet.py`: PASSED, 94 legacy sites in 83 files. `node scripts/verify-runtime.js --pages profile.html,chatbot.html,dashboard.html,agents.html,matrix.html`: PASS (5 pages).

**Not done / not verified.** 94 copies remain, mostly in page `<script>` blocks (`profile.html` 5, `elements.html`/`honors.html` 3 each). The owner shortcut `is_owner ? 27.8367 : ...` is unchanged: it is a rounded apex, not the canon `27.836687`, and changing it alters owner-visible output, so it is a product decision. 
