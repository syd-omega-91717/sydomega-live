### Tell me: the confirmation was hidden behind the phone's bottom bar; add Undo (2026-12-25)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Found.** At 390x844, after saving from Home's Tell me box, "Goal added to your sky." rendered at y 835-859, behind the bottom bar.
A save that failed reported in the same hidden line.
**Changed.** Messages from the box now appear under it (`.sky-told`). A saved goal, worry or need has **Undo**: it runs the same
delete as the star's Delete button (advisor copy first), and puts the words back. The three priority inputs on `dashboard.html`
got labels.
**Verified.** Headless Chromium with a recording stand-in: message visible at y 469-513; failed Undo keeps the entry and says so;
successful Undo removes it. Against production, inside a `DO` block that raises to roll back, an approved member could insert a
goal, concern and need, and another user id saw none of them; counts afterwards were 0.
**Not done.** No Undo for Person (dormant). One unlabelled text input remains on the dashboard. New strings are model-written.
