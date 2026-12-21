### Phone dashboard: the not-started chips become one swipe row (347px to 136px) (2026-12-19)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

On a phone the TODAY panel's nine dashed "not started" chips wrapped into five rows and the "PICK ONE TO BEGIN" label sat
inline beside the first chip: the panel was 347px at 390x844 and 407px at 360x640. The chips now sit in a `.otd-chips`
wrapper (`display:contents`, so desktop layout is unchanged) which below 700px is a single scroll-snap row under the label:
136px at both phone sizes. Chips keep their 44px height. Desktop 1280x720 stays 166px, no overflow, 0 page errors.
Not verified: real touch swiping, and that a member with all nine modules started (no chip row at all) is unaffected.
