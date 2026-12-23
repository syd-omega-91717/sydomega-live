### Achievements and Awards merged into the Hall of Honors (2026-12-23)

**Why.** The owner asked for far fewer pages without losing content or functions. `honors.html` already had a MY
RECORD tab, and `achievements.html` and `awards.html` covered the same subject.

**Change.** MY RECORD now also holds the sky of completed work and the member's history (tasks, trophies, medals,
certificates; new `omega-honors-record.js`). A new AWARDS tab holds the award programme, honours, milestones and
ceremonies. The six motivation notes and four award-architecture notes are in SCIENCE. Both old pages are deleted
and redirect permanently (`vercel.json`, carried to Cloudflare by `portable-host-config.py`). On phones the twelve
certificate, trophy and medal slots stacked one per row (a platform rule collapses `.slots`); they now wrap, and the
MY RECORD rows went from 3897px to about 290px each at 390px wide.

**Not carried over, on purpose.** The CREATE tab (the page removed it at load), the category filter chips (the board
listed records that carry no category) and the separate BOARD view (same rows as the history list).

**Verified.** Headless Chromium with a member stub at 1366px and 390px: the three tabs render, no page errors, no
horizontal overflow, no duplicate ids. The history was exercised only in its empty state (the stub has no rows).
`ci-local.sh` result recorded in the PR. Not checked on the live site or a real phone.
