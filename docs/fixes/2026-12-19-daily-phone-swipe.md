### Phone dashboard: Daily Three becomes a swipe row (2026-12-19)

**Why.** `.odl-grid` is `repeat(auto-fit,minmax(min(100%,230px),1fr))` (`omega-daily.js:143`), so on a phone the three cards (Oracle word, Daily quiz, Film of the day) stack: 266 + 259 + 220 = 769px of cards, 919px for the section, in a page where the member has not yet reached the readiness and Today blocks. Measured with the verify-in-browser harness, `mobile:true`, 390×844, `getBoundingClientRect`.

**Fix.** One rule in the existing stylesheet string of `omega-daily.js`, `@media (max-width:700px)`: `.odl-grid` becomes a flex row with `overflow-x:auto`, `scroll-snap-type:x mandatory`, `overscroll-behavior-x:contain`; each `.odl-card` is `flex:0 0 82%` with `scroll-snap-align:start`, so the next card peeks in at the edge. Every card is still a real focusable control; keyboard focus scrolls the row. Desktop keeps the grid.

**Verified.** Same render after the change: section 919 → 425px at 390×844 and 360×640 (cards 230×266 and 205×266, page `scrollWidth` equal to the viewport, 0 page errors). At 1440×900 the grid is unchanged (three cards 406px wide, section 348px). `python3 -m unittest scripts.tests.test_daily_phone_swipe` 2 tests OK, `test_daily_card_hints` still OK. Screenshot at 390px shows card 1 fully readable and card 2 cut off at the right edge.

**Not done / not verified.** Swiping was not exercised (headless render, no touch drag); only the layout and the peek were. There is no dot indicator or "1 of 3" text, so the peek is the only hint that there are more cards. The done state of each card (after playing) was not rendered on a phone. Not checked on a real device.
