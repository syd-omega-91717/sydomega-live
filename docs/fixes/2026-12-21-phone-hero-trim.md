### Phone hero trimmed from 1,703px to 1,282px (2026-12-21)

**Why.** Measured in headless Chromium at 390px on `index.html`: hero 1,703px = copy 518 + sculpture 434 + capability rail 642 (four rows with descriptions, plus the "built for a sovereign future" slab). The rail's descriptions repeat what each linked page says.

**Fix.** `omega-landing-system.css`, one `@media (max-width:700px)` block at the end: sculpture and its canvas 260px (`!important`, because `omega-sculpture.js` sets the canvas height inline from `data-sculpt-height`); rail rows tightened and left-aligned; `.ohz-rail-d` descriptions hidden on phones. Nothing removed from the DOM; desktop and tablet are untouched.

**Verified.** 390px: hero 1,703 -> 1,282px (rail 642 -> 396, sculpture 434 -> 260), page 4,383 -> 3,963px; CTA still at y=434; no horizontal overflow; 0 page errors; rail rows 51px tall (tap target). 820px: hero 1,510px and page 3,664px, identical to before. Screenshot of the rail at 390px shows four left-aligned rows and the slab.

**Not done / not verified.** The copy block (518px) is unchanged. The sculpture was only rendered by the headless software rasteriser, not on a real phone GPU. The hidden descriptions are `display:none`, so screen readers on phones no longer hear them; the row titles and links remain.
