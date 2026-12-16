### Generative music control for pages with no visible topbar (2026-12-15) (2026-12-15)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Why.** `docs/fixes/2026-12-14-audio-toggles-visible-mount.md` left pages with no `.topbar` (`dashboard.html`, and `settings.html` until a tab with a topbar is opened) with no way to start the generative music. The owner decided on 2026-12-15 that members get the control.

**Rejected first: the controls dock.** A music button was added to `#omega-controls-dock` (`omega-controls.js`) and measured 0x0 on `dashboard.html`: calm mode (`bg.js:1287`, default ON since 2026-10-04, "pages with less text and not disturbing") sets the whole dock `display:none`. Reverted; calm is the owner's rule and the dock cannot carry a control by default.

**Fix.** `nav.js` renders `.on-music-wrap > button.on-music[data-music-toggle="side"]` beside LOG OUT, hidden inline. `omega-music.js` `syncDock()` (run from the existing poll, `omega:populated` and click handlers) shows it only while no visible `.topbar` and no page-supplied control exists, so a page never shows two; the topbar mount ignores the `side` button when deciding whether a page supplied its own. The label sync writes the short `♬ ON`/`♬ OFF` for it (the sidebar is 80px wide). No new fixed element, so nothing joins the bottom-chrome stack.

**Verified (headless Chromium, signed-in stub, 1280px, real hit-testing).** `dashboard`: side button 68x32, one control; click gives `♬ ON`, `aria-pressed=true`, `window.Tone` an object, 0 page errors. `agents`: topbar button 118x40 shown, side button 0x0 (hidden). `settings`: side button shown while its topbars are hidden. `node --check` clean.

**Not done / not verified.** At 390px the sidebar is collapsed, so on a topbar-less page the control is 0x0 and mobile members still have none there. No sound was heard (headless). The ambient toggle has no equivalent fallback. `ci-local.sh`: 35 passed, 2 failed, both environmental and independent of these files: 2j (`omega-registry.py` refuses a shallow clone) and 9b (`vercel-build.sh` fails on Git LFS pointer files in this sandbox); a third failure seen on the first run did not recur and was not identified.
