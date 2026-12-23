# Sky: every string comes from the language packs

**Was:** `omega-life-sky.js` was English only apart from the first-minute guide, so a non-English member got a mixed screen.

**Now:** its labels, messages, notices and screen-reader text are in `T_EN` and all six packs, and redraw on `omega:lang`.
The close button and card title use logical (start/end) spacing; in Arabic the button had covered the card's label.

**Evidence:** headless Chromium, stubbed data, Arabic on `mylife.html` (390) and `dashboard.html` (1366): no Latin text or
label left inside `.sky` at start, at the first reading, or with a card open; back to English restores it; no page errors.
Translations are machine-written and not reviewed by native speakers.
