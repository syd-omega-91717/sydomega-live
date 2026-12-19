# Calm: fold the platform navigator's concept catalogue

**Found (measured, headless render, 1440px, signed-in stub):** `omega-platform-navigator.html` is a concept catalogue
(its own copy: "36 Planned Capabilities ... None of these is verified as a live feature"): 12 agent sections, 36 product
cards, plus pricing tiers. With Calm off it is **30,129px** tall; with the fold, **3,833px** (12 headers, 92px each).

**Fix:** `omega-calm-navigator.js` + `css/omega-calm-navigator.css`, loaded by the page itself. Under
`html[data-omega-calm]` each `.agent-section` shows its header (name, domain, "N concepts", chevron) and opens on click or
Enter/Space. The page's own filter buttons keep working: choosing an agent opens it,
"All Products" folds everything. Nothing is deleted or rewritten; the module returns before touching anything when Calm
is off. DOM calls only (no innerHTML). A page-level `[class*=header]` rule made `.agent-header` inline-flex with 15px
padding, so the fold needed `display:flex!important` to reach 92px per section (first attempt measured 176px).

**Verified:** Calm on: 0 cards visible, 0 page errors, no horizontal overflow; opening Merchant shows its 3 cards; filter
Oracle opens Oracle only; All folds again. Calm off (`omega_calm=0`): all 36 cards visible, added count/chevron hidden.

**Not changed:** the pricing-tier and "Complete Picture" sections (about 1,900px) stay as authored; pricing copy is a
payments-adjacent claim and is not mine to restyle. Mobile (390px) measures 8,843px folded, dominated by those sections.

**Pre-existing, not from this change:** `scripts/omega-production-surface-contract.py` (ci-local step 9b) fails with
242 "missing unified background" lines identically on clean `origin/main`.

## Follow-up: review finding on 65f71af (verified, then fixed)

Codex noted that `role="button"` on `.agent-header` flattens its descendants for assistive technology, so the `<h2>`
domain titles stop being headings. Correct: a button's children are presentational. The header no longer has a role; each
`h2.agent-title` now holds a real `<button class="calm-fold-btn" aria-expanded>` (the accordion pattern). Measured: 12 h2,
12 buttons inside them, 0 `[role]` on headers; Enter toggles, a header click still toggles; filters and Calm-off (36
cards, 30,129px) unchanged; 0 page errors.
