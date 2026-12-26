### The weekly review's life block never appeared: its script ran before the database client existed (2026-12-26)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Found.** `weekly.html` loads `omega-life-week.js` (defer) before `bg.js` (defer). `bg.js` creates `window.OmegaSB`, so the
module found none and returned. In headless Chromium with member rows the block stayed hidden. `intel.html` had the same order
for `omega-intel-native.js`.
**Changed.** Both wait for `DOMContentLoaded` when the client is not there yet. The block also says what the member added in
the last 7 days, and the Sky's "What your days say" card links to it.
**Verified.** Same stand-in: the block is visible at 390 and 1280 with the new line; the link renders in English and French.
**Not verified.** Not seen on the live site. The block's own text is English only.
