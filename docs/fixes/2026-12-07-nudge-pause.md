### One member-controlled pause for every in-app nudge (I20) (2026-12-07)

**Why.** `omega-reminders.js` and `omega-microlesson.js` each keep their own on/off switch (`omega_reminder_prefs`, `omega_micro_prefs`), so a member who is ill or away had to find two switches and turn both off, then remember to turn both back on. Proposed in `docs/IDEA_INTAKE.md` on 2026-11-30 (I20), measured there only as the duplication.

**Fix.** `omega-nudge-pause.js` (new): one `omega_nudge_pause_until` value, set only by a button press (1 day, 1 week, until the member resumes), read by `omega-reminders.js:155` before `evaluate()`/`claim()` and by `omega-microlesson.js:116` as the first check in `eligible()`. Loaded by `bg.js:1383` ahead of both. Card at `notifications.html:49`. Fails open: junk JSON, wrong shape, unreadable storage and a past time all mean "not paused", and a passed time removes the value. Neither module's own setting is touched. `scripts/tests/test_nudge_pause.py` (13 tests).

**Verified.** Headless Chromium, fake clock, `dashboard.html` with 3 words due and micro-lessons on:
- control, no pause: the card appears after 2 min idle;
- paused 3 days, and paused until resume: no card;
- a past time, a corrupt value (`{not json`) and a wrong shape (`{"until":"x"}`): card appears (fails open); the past value is removed;
- a 1 h pause, then 2 h later: card appears (ends by itself);
- `notifications.html`: three 44 px buttons; PAUSE 1 WEEK stored an end time exactly 7 days out; RESUME NOW removed it; `omega_micro_prefs` stayed `{"on":true}` throughout;
- 6 planted faults (fail closed on corrupt, past time still paused, reminders check after `claim`, micro-lessons ignoring the pause, touching a module's own key, loader after its consumers) each fail a test; restored, 13/13 pass; 0 page errors.

**Not done / not verified.** The reminders side was not exercised in a render (an attempt to drive it with the fake clock hung and was abandoned); it is pinned by a source test only (check precedes `evaluate()` and `claim()`). Only the two opt-in nudge modules consult it; other prompts (consent banner, tour, celebration) are not nudges in this sense and are unchanged. The key is `omega_`-prefixed and so is mirrored by `omega-member-state.js`: a pause set on one device would follow the member to another once restored, which is intended for "I am ill" and was not exercised. English-only copy.
