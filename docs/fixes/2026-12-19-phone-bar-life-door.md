### Phone bottom bar gains LIFE and matches the dock order (2026-12-19)

**Why.** The desktop dock became HOME, ME, LIFE, GROW, MONEY, PEOPLE, UNIVERSE (merged in #1791), but the phone bar
(`nav.js` `MOB5`) still read HOME, GROW, MONEY, UNIVERSE, MENU, so the daily-log door was two taps away on a phone
and the order contradicted the dashboard cards.

**Fix.** `MOB5` is now HOME, LIFE, GROW, MONEY, MENU. UNIVERSE (and ME, PEOPLE) stay one tap away in MENU, which lists
every door. Six items would not fit 360px, so one had to give; UNIVERSE is the least daily of the four.

**Verified.** Render, mobile context (touch), `dashboard.html`: at 360px each item 72×64px, label scrollWidth equals
clientWidth for all five (no clipping); at 390px 78×64px; 0 page errors. `test_nav_eight_doors` 13 tests pass (bar order
and no `cosmos` entry asserted); `audit-information-architecture.py` PASS; `brand-glyph-check.py` clean (the LIFE glyph
carries U+FE0E).

**Not done / not verified.** Other pages' bars not rendered (one shared code path). The floating gold Ω button still
overlaps content near the bar on the dashboard; not touched here.
