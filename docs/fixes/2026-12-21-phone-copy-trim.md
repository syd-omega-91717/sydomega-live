### Phone hero copy block trimmed from 518px to 398px (2026-12-21)

**Why.** After the hero trim (PR #1807) the copy block was still 518px at 390px wide (615px at 320px). Measured per child: the four stats sat in a 2x2 grid (132px) and the gaps between kicker, lede, button and stats added about 60px.

**Fix.** `omega-landing-system.css`, one `@media (max-width:700px)` block at the end: stats in one row of four (22px numerals, 9px labels), tighter margins above the lede, button and stats. The wording is unchanged and nothing leaves the DOM; desktop and tablet are untouched.

**Verified.** Headless Chromium, `index.html`: copy block 518 -> 398px at 390 and 430px, 615 -> 495px at 320px; page 3,963 -> 3,843px at 390px. The enter button moved from y=434 to y=404 at 390px. No horizontal overflow and 0 page errors at 320, 390 and 430px; every stat label fits its column (checked by `scrollWidth`). A 320px screenshot with the consent banner hidden shows the button and one row of four stats.

**Not done / not verified.** Not checked on a real phone, and 9px stat labels are small (they were 12px). The headline still wraps to three lines at 320px.
