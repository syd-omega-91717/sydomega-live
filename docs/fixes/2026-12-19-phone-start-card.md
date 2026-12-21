### Phone dashboard: the do-this-now card shrinks from 204px to 139px (2026-12-19)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

On a phone the "Start here / Do this now" card stacked kicker, three lines of text and a full button row: 204px tall at 390x844
and 360x640. Below 700px it is now a grid with the kicker and the button on one row and the text beneath: 139px (button 44px
high, so the tap target holds). Measured with the verify-in-browser harness at 390x844, 360x640 and 1280x720; desktop stays 93px,
no horizontal overflow, 0 page errors. Not measured: the card with a long "Do this now" sentence (text wraps under the button row,
untested at more than three lines) and the doors heading position, which also depends on the other open dashboard PRs.
