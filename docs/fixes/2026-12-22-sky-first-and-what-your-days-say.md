### The Sky reads your days back to you, and the home page stops burying it (2026-12-22)

**Observed** (rendered `dashboard.html` in the headless harness, and queried the live project):
- The first-visit tour (`omega-tour.js`) scrolled the member past the Sky to Today's three.
- Under the Sky the calm home stacked the hero, the doors and Today's three.
- Nothing on the page said anything about what the member had entered.
- Live, 2026-12-22: `member_goals`, `member_profile_items`, `member_daily_entries`, `member_people` and
  `life_entries` each held 0 rows, with 9 profiles.

**Changed**
- `omega-life-sky.js`: a "What your days say" panel with a 30-day mood skyline and up to five lines from `notice()`.
  Plain arithmetic in the browser, no AI, each line only above a minimum number of real entries. It reads the last
  60 daily rows instead of today's only.
- `omega-tour.js`: the first step points at the Sky.

**Verified:** `scripts/tests/test_life_sky_notice.py` (the thresholds), and a stubbed render at 1366 and 390 px with
seeded and empty data: no page errors, no horizontal overflow. Not verified against a real signed-in account.

**The banner** (owner's choice, same day): in the calm view the hero is now the lion and the member's name (150 px
desktop, about 200 px at 390 px); its other lines and Today's three wait behind "Show more". A first attempt hid the whole
hero and broke `scripts/tests/test_lion_scene.py`; this version passes it (19/19).

**Desktop doors** (owner's choice): above 760 px, where the side menu shows, the "Where to?" heading and six door
cards are hidden and only the search box stays. Phones keep them.

**Not done:** `life_profile_people_enabled` stays `false` (the owner's decision).
