### Calm home: dashboard first screen (2026-12-17)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**What changed.** `dashboard.html` first screen went from 4,439px / six stacked header bands / ~79 cards loaded at once to
2,791px: greeting hero, six plain-language doors (Me, Life, Grow, Money, People, Universe), Today's three, intent box,
then one "Show more on this page" control. Four of six workspace tabs sit behind "More views". Nothing was deleted: the
hidden bands, ecosystem board, dock, weather and brief remain in the DOM (modules that fill them are unaffected).

**Scope and switch.** Every rule is under `html[data-omega-calm]` — the existing per-viewer Calm mode in `bg.js`
(default ON, Settings toggle). Calm off ⇒ the old dashboard, measured about 8,100px with doors/more hidden.

**Evidence (headless Chromium, stubbed Supabase, real webfonts).** 0 page errors at 1440 and 390; no horizontal
overflow; Show more reveals `.oeh-left` and the command dock; "Platform" tab still activates; `audit.py` 0 critical/8
warnings (baseline); `module-contract.py` PASSED; `omega-registry.py --check` OK after regeneration.

**Traps hit.** (1) `data-omega-calm` is bg.js's Calm switch — first guard attribute collided (§8.1 class 5b); renamed
`data-omega-calm-home`. (2) `omega-readable-layout-v2.css` forces `.oeh-title` size with `!important`; the hero title
needs `!important` to answer it.

**Not done.** Other 13 hub pages still carry their own header band; `Show more` placement relies on `.intent-box`.
