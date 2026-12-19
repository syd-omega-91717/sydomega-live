### Daily Three text cards fill their empty space (2026-12-19)

**Why.** In a 1440×900 render of `dashboard.html`, the Oracle Word and Daily Quiz cards were 190px tall with a heading,
one line of text, then ~100px of nothing above the button (the film card beside them is a full poster). They looked
unfinished next to it. `.odl-btn{margin-top:auto}` pushes the button down, leaving the gap.

**Fix.** `omega-daily.js` adds a decorative, `aria-hidden` preview before the button: a 2×5 tile board (first two
tiles lit) on the Oracle card, three numbered pips on the Quiz card. Colours come from the card's own `--odl-c` via
`color-mix`. The solved/done states are unchanged (no preview).

**Verified.** Render at 1440×900 scrolled to the section: the gap is filled on both cards, no layout shift in the
film card, no page errors. `python3 -m unittest scripts.tests.test_daily_card_hints` (3 tests).

**Not done / not verified.** Phone width not re-rendered; the tiles are 30px and flex-wrap-free, so they fit a 390px
card, but that is arithmetic, not a render. A short-laptop (1280×720) compaction of the hero was tried and dropped: it
only moved the doors from y=694 to y=660 without hiding content, so the fold problem there still needs a layout change.
