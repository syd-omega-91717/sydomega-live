### Generative music control in the phone menu (2026-12-16) (2026-12-16)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Why.** `docs/fixes/2026-12-15-music-sidebar-fallback.md` left phones without a control on topbar-less pages: below 761px the `aside` is `display:none` (`nav.js` media rule), so the sidebar button measured 0x0 at 390px. The owner chose the opened menu.

**Fix.** `nav.js` adds `button[data-music-toggle="drawer"]` to the phone menu's quick row (`.drawer-quick`, beside SEARCH, CONCIERGE, COMMAND), styled from the COMMAND button's own inline style. `omega-music.js` treats `drawer` like `side`: the topbar mount and the dock sync ignore it when deciding whether a page supplied its own control, and its label is the short `♬ ON`/`♬ OFF` (four 86px items fill 14..376 of 390). It is always present in the drawer (only seen when opened), so on a page with a topbar the drawer offers a second control for the same state; both labels stay in sync through the existing label loop.

**A bug found by measuring.** The first render showed the drawer closing on tap: `nav.js` closes the drawer from every `.ds-link` click (the "close on navigation" handler), and the new button carries `ds-link` for its styling. That selector is now `.ds-link:not([data-music-toggle])`.

**Verified (headless Chromium, signed-in stub, 390px mobile emulation, real taps through the MENU button).** `dashboard` and `agents`: button 86x44 at x 290..376, tap gives `♬ ON`, `aria-pressed=true`, `window.Tone` an object, drawer still open, 0 page errors. 1280px desktop re-run: drawer button 0x0, sidebar and topbar behaviour unchanged. `check-inline-js`, `audit.py` (0 critical, 8 warnings) and `context-budget` pass.

**Not done / not verified.** No sound was heard (headless). `ci-local.sh` was not re-run in full; its two failures on the previous change were environmental (shallow clone, LFS pointers). The harness' `dismissOverlays` does not remove the Shepherd tour overlay, which blocks taps on a fresh page; the check removed it in its own script. The ambient toggle still has no fallback anywhere.
