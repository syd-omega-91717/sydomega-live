### Nudge pause: the reminders side verified, and the harness finds the installed Chromium (2026-12-14)

**Why.** Last week's I20 (one pause for every in-app nudge, merged as #1734) was marked PARTIAL because the reminders half was pinned by a source test only: driving it with the fake clock hung and was abandoned. This week the new container also had a different Chromium revision (`chromium-1243/chrome-linux64`) than the one the harness hardcoded (`session.js:14`, `chromium-1194/chrome-linux`), so every render died with "executable doesn't exist" before any page loaded. `.claude/skills/runtime-verify/SKILL.md` documents symlinking the new build onto the old path; that is a manual step each container.

**Fix.**
- `.claude/skills/verify-in-browser/harness/session.js`: `findChrome()` resolves `OMEGA_CHROME`, then the legacy path if it exists, then the highest `chromium-<rev>` under `/opt/pw-browsers` in either `chrome-linux64` or `chrome-linux`, else Playwright's default. `launch()` only passes `executablePath` when one was found. `verify-in-browser/SKILL.md` says so. `scripts/tests/test_harness_chrome.py` (6 tests).
- `docs/IDEA_INTAKE.md`: I20 is SHIPPED with the evidence below.

**Verified.**
- With the symlinks I had made removed (`ls /opt/pw-browsers | grep -c 1194` printed 0), the harness resolved `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` and rendered `dashboard.html`; `OMEGA_CHROME=/nope` overrides it.
- Reminders, `dashboard.html`, fixed clock 14:00, prefs `{on:true, mode:'fixed', time:'12:00'}`, two open rituals stubbed on `window.OmegaToday`, three 31 s clock jumps:
  - not paused: `omega_reminder_sent` carries a `routine` time (the offer was claimed);
  - `{"until":"resume"}` and a 3-day pause: `omega_reminder_sent` is null (nothing claimed), `OmegaNudgePause.paused()` is true;
  - `{"until":1000}` (past): not paused, the offer is claimed;
  - 0 page errors in all four.
- The scenario that hung last week was driven with `page.clock.runFor(31000)` per tick; `fastForward(31000)` then `runFor(800)` per tick does not hang.
- 5 planted faults in `findChrome()` (override last, a hardcoded launch path again, lowest revision, no `chrome-linux64` layout, throwing on a missing directory) each fail a test; one earlier mutation was a no-op and survived until I redid it properly.

**Not done / not verified.** The reminder card itself was not seen on screen: it is not in the DOM after the three jumps, and the claimed offer is the evidence of delivery, so the card's own rendering and auto-dismiss were not re-checked. The member-state mirror carrying a pause to another device was not exercised. `scripts/build-og-image.js:146` and `runtime-verify/SKILL.md` still name `chromium-1194`; `verify-runtime.js` was not run this week, and I did not change either.
