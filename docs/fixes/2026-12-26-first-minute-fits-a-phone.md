### First minute: the faces and the Add button were under the phone's bottom bar (2026-12-26)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Found.** Walking it as a new member in headless Chromium: at 360x640 the faces the guide asks you to tap were below the fold
and under the bottom bar; at 390x844 step 2's Add button was cut off; the face expressions were hard to tell apart; and
"Name what would help" opened its input under the bar.
**Changed.** While the guide is on: a shorter sky (120px), a compact question card with Skip beside its title, mood faces
hidden during the goal and concern steps, larger faces (46px below 381px wide), and each new step scrolled into view.
The follow-up input is scrolled to the middle of the screen.
**Verified.** Stand-in database at 360x640, 390x844 and 1280x800, dashboard and mylife: question and answer both on screen at
each step; a failed mood save shows its message. `test_life_sky_first.py` pins the rules (source checks, not a render).
**Not done.** No real phone and no on-screen keyboard was tested. No member has been observed using it.
