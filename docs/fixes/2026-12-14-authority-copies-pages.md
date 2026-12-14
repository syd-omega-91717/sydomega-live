### Authority formula: four pages with several copies share one helper (2026-12-14)

**Why.** After #1757, 94 hand-rolled copies of `sqrt(A^3+B^3+C^3) x phi/e` remained. Page scripts hold most of them.

**Fix.** `agents.html`, `elements.html`, `profile.html` and `sovereign-ai.html` each got one `authOf(a,b,c)` helper at the top of their first bare `<script>` that calls `OmegaCanon.authorityOf` when loaded and keeps one inline fallback; their standard-form call sites now call it. Baseline 94 -> 89 (`authority-formula-ratchet.py --update`, which only lowers).

**Method note.** A first pass changed 34 pages and moved the count by only 5, because the helper's own fallback is a site the ratchet counts: on a page with one copy the helper changes nothing but adds code. Thirty single-copy pages were reverted. Only a page with two or more copies gains from a local helper; the remaining single-copy pages need a shared loader, not a per-page helper.

**Verified.** `python3 scripts/authority-formula-ratchet.py` PASSED (89 legacy sites in 83 files). `python3 scripts/check-inline-js.py`: every inline script parses. `node scripts/verify-runtime.js --pages agents.html,elements.html,profile.html,sovereign-ai.html`: PASS (4 pages). `bash scripts/ci-local.sh`: ALL 37 BLOCKING CHECKS PASSED.

**Not done / not verified.** `profile.html:1710` (the `c||0.001` and x1000 variant) and the `honors.html`/`levels.html`-style pages whose sites sit before any bare `<script>` (module scripts) were not changed. The old and new bodies are the same expression, but no per-page output comparison was run.
