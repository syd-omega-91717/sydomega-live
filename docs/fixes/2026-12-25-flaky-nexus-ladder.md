### Two flaky browser checks: a moving Nexus graph and a clock write on Ladder (2026-12-25)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Nexus.** `verify-hidpi-pointer.js` failed at random on `nexus.html` (PR #1832, and once on `main` locally). The graph's force
layout ticked for ever, even under reduced motion, so each scan caught the nodes in different places. Under reduced motion
`nexus.html` now lays the graph out once per canvas size (300 ticks from the seeded positions) and holds it still. The window
resize handler now goes through `size()`, which ignores a zero box, then refits for a changed pixel ratio. Large graphs get fewer
settle steps (about 2 million pair and edge operations), never under 10. Normal motion is unchanged.

**Ladder.** `verify-ladder-climb.js` "the simulation writes nothing" compared all of localStorage before and after a slider move;
`omega-chrono.js` writes a time-spent counter every second (seen by logging `setItem` calls with their stacks). It now records
`setItem`/`removeItem`/`clear` calls made while the input event runs, and compares both stores in the same step (for `localStorage.key =`). Limit: a write the slider deferred to a later timer
would not be seen; `omega-ladder-climb.js` has no storage calls today.

**Verified.** Nexus: 24 runs, 12 one at a time and 12 four at a time, all 12/12. Ladder: passes, and fails with a write planted
in the slider handler.
