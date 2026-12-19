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

## Follow-up: the same treatment on the 13 hub pages (`omega-calm-hubs.js`)

Hubs (profile, ascend, cosmos, vault, order, life, services, intel, sovereign-ai, govern, invest, achieve, media) opened
with up to four stacked bands — the "Unified Workspace" console, a module-chip row, a 20-chip `#hub-tools` wall, and the
section sub-nav (Grow: 4 bands, ~330px before any content). One strip of up to 8 tiles now replaces them, built from the
links those bands already hold (`#omega-workspace`, `.omega-module-picker`, `#hub-tools` buttons) with the accent from
`OmegaAxis`; "All N modules" restores the originals (search included). Loaded from `bg.js` `loadHubScript`, skipped on the
dashboard and in embedded frames. Scoped to `html[data-omega-calm]` like the dashboard half.

**Evidence (headless Chromium, 13 hubs × desktop/phone/Calm-off).** 0 page errors, 0 horizontal overflow; Calm off ⇒
bands visible, strip hidden; "All modules" opens the console; a `#hub-tools` tile click proxies to the original button
and loads the module frame (0 errors). `esc-copy`/`xss-sink` ratchets, `module-contract`, `audit.py` 0 critical, the
domain-hub unit tests and `omega-registry --check` pass.

**Two bugs found by the check, fixed before commit.** (1) `sovereign-ai` and `media` expose no module links, so no strip
is built — but the CSS hid their bands anyway, removing their only module list. The hide rule now requires
`.calm-hub-ready`, set only when a strip exists. (2) Grow showed 5 tiles on one run and 8 on another: `#hub-tools` fills
in after the first build. `sync()` now re-renders while the observer's 12 s window is open.

**Known limit.** On `order`/`cosmos` the page's own card grid already lists the same modules, so the strip repeats it;
the net is still fewer bands, but the duplication is real.


## Follow-up: review findings on 65383fd (both verified in a render before fixing)

- **Hub tile hid its own panel.** A tile built from a `#hub-tools` button only clicked the original button; the module
  panel renders into `#hub-tools`, which the strip hides until "All modules". Measured before: host not visible after
  the click. Now the tile opens the hub first, and the hide rule also yields while `.omega-domain-hub-view-active` is
  set (a deep link `?omega_module=` was affected too). After: host visible (1555px), deep-link view visible.
- **Calm off still rewrote the hero.** Only the CSS was gated, so with `omega_calm=0` the eyebrow, title, sub and
  buttons were replaced. The earlier "Calm off restores the old dashboard" line was wrong for that text. `build()` now
  returns before touching anything unless `html[data-omega-calm]` is set. Measured with `omega_calm=0`: title
  "Omega Ecosystem", original three buttons, no doors, no `data-calm-built`.
