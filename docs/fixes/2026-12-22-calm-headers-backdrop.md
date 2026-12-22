### Calm mode: duplicate header rail and loud backdrop (2026-12-22)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

Evidence (headless render of `mylife.html`, 1366x800, signed-in stub): `#omega-context-rail` held one link, `LIFE>/life.html`,
the same target `#omega-workspace` links as `Ω LIFE`; the orbit diagram crossed the headline; `.ml-wrap` had no padding.

Change: in Calm mode (the default) `bg.js` hides the rail when `#omega-workspace` exists and draws
`#omega-particles-canvas`, `#omega-fx` and `.omega-cinematic-layer` at 0.22 opacity. `mylife.html` gets side padding.
Undo: delete the two rules in bg.js's `omega-calm-style` block, or turn Calm off in Settings.

Not verified: the live site, and pages other than dashboard, mylife and life by eye.

Follow-on, same day: the owner approved switching on `life_profile_enabled`, `life_profile_items_enabled` and
`life_profile_daily_enabled` (set true in the live `platform_settings`; `life_profile_people_enabled` stays false).
Verified in a rolled-back transaction as an approved non-owner: one insert and read on each of the three tables.
My Life and Goals & Dreams are now in the Life menu, and `privacy.html` describes what these pages store.
