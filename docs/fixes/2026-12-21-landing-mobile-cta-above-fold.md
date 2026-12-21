### Landing page: the only call to action was below the first phone screen (2026-12-21)

**Why.** Measured in headless Chromium (390x700, signed out, `index.html`): the sole primary action, "ENTER THE PLATFORM", sat at y=908, below the 700px screen. `omega-landing-system.css:891` pins `.ohz-hero-art` first (`order:-1`) at every width under 1200px, and the signet mount is `min(62vh,520px)` tall, so a phone's first screen was an emblem and the bottom tab bar. The page is also 10,812px tall at that width.

**Fix.** CSS only. Under 900px (one column) the hero art returns to document order, so kicker, headline, line and button come first and the emblem sits directly below. 901-1200px keeps art-first (tablet screens are tall enough).

**Verified.** Same harness, same viewport, after: CTA y=434 at 390px, y=410 at 820px, no horizontal overflow at either; desktop 1440 unchanged (CTA y=715 at a 700px-tall window, so below the fold only on short desktop windows). Screenshot read by eye at 390px: headline, line, button and the first two stats are in the first screen.

**Not done / not verified.** The 10.8k px page length is untouched. `scripts/tests/test_omega_visual_runtime.js` fails on `main` before this change too (asserts a selector string missing from `omega-visual-runtime.js`); not investigated. `omega-registry.py --check` cannot run in this shallow clone. No before/after pixel-noise floor was measured, so the claim is about position, not about visual preference.
