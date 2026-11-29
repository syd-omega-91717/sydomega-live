### saga.html: the player can play any released episode, and cannot reach a draft (2026-11-29)

**Why.** `omega-saga.js` built the animatic player from `saga.episodes[0]` (`init`), and the page heading and its "Six scenes, about three minutes" line were static text in `saga.html`. Releasing a second episode would have meant editing the page by hand. Reading the player for that also turned up three latent faults that only show once an episode can change: the stage's aria-label was the literal string `Episode 1 player`; each `buildPlayer` call added a `visibilitychange` listener on `document` that was never removed; and the end-of-episode button scrolled to the trial without choosing the episode's own gate (`cta.gate`).

**Fix.** `omega-saga.js`: `showEpisode(i)` stops the previous player, sets the heading and the "N scenes, about M minutes" line from the episode's own data, and rebuilds; `renderEpisodePicker()` adds an "EPISODE n" button group only when `saga.episodes.length >= 2`. `buildPlayer` labels itself `Episode <n> player`, and its `stop()` now also removes its `visibilitychange` listener and cancels the running animation. For episodes after the first, the end button selects `cta.gate` when that gate is open and otherwise falls back to the old scroll; Episode 1 behaves as before. `saga.html`: one `id="saga-ep-meta"` on the existing paragraph. The player reads only `saga.episodes`, the released list; the drafts under `unreleased_episodes` are never touched, and `scripts/tests/test_saga.py::PageWiring` pins that, the episode-derived label and the listener cleanup.

**Verified.** Real Chromium through `.claude/skills/verify-in-browser` (a scratchpad copy of the harness with the Chromium path changed for this container):
- Real data (one released episode): heading `EPISODE 1  THE QUIET AT THE FIRST GATE` identical to the old static text, meta line identical, no picker, 6 scenes, 0 page errors.
- Fixture with draft episode 2 promoted into `episodes`: picker shows `EPISODE 1|true`, `EPISODE 2|false`; switching gives `EPISODE 2  THE PRICE OF THE SECOND GATE`, "Five scenes, about two minutes.", 5 scene dots, label `Episode 2 player`; switching back reproduces the first view exactly; the end screen shows the stinger and button; 0 page errors.
- End button with the episode's gate open (device record of Gate 1 cleared, trial first moved to Gate 1): after episode 2 the trial is `GATE 2  GATE OF ABUNDANCE`. With Gate 2 sealed, the trial stays on Gate 1.
- `python3 -m unittest scripts/tests/test_saga.py`, `scripts/contract-suite.py` and the full `scripts/tests` run: see the PR.

**Not done / not verified.**
- No episode other than Episode 1 is released, so nothing visible changes in production; the second-episode behaviour was verified only against a fixture served in place of the file.
- The picker and its buttons were not looked at in a screenshot or on a phone-width viewport; they reuse the existing `.sg-ctl` / `.sg-btn` classes.
- Narration and sound across a switch were not exercised (no audio device); `stop()` cancels speech and fades the drone as before.
- The drafts are still below Episode 1's release bar (see `GAP_ANALYSIS.md` section S).
