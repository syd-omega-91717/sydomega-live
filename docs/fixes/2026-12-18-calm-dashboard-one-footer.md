### Calm dashboard: one footer, no duplicate hub orbs (2026-12-18)

**Why.** In Calm view the dashboard Today layer showed the page footer twice and two identical "12-fold hub" orbs, 2,838px tall at 1440 wide.

**Fix.** `css/omega-calm.css` section 7 hides, only under `html[data-omega-calm]` on the dashboard, the `.lf` footers and the wrappers of `.omega-page-emblem-link` inside `#l-today`. Nothing is removed from the DOM; Calm off restores everything.

**Verified.** Headless Chromium, 1440 wide, tour dismissed: page height 2838 -> 2072 px; screenshot of the lower half shows Readiness, Today tiles, intent box and Show more, no orbs or duplicate footer. Mobile 390 renders at 7572px tall (not compared to a before).

**Not done.** No ci-local run, no before/after at mobile, Calm-off view not touched. Direction doc: `docs/life-profile/ONE_BODY_VISION.md`.
