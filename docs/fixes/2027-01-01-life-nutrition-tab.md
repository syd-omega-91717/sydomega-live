# 2027-01-01: nutrition joins the Life tabs

Request: one page with tabs for sleep, water, nutrition and mood. Sleep, water and mood were already
tabs of `life.html`; only nutrition was missing, so no new page was made.

- `life.html`: nutrition added; the four sit together. Registries updated: bg.js, nav.js,
  omega-single-page-workspaces.js, config/omega-domain-hub-panels.json (106 to 107).
- The authority constant (APEX AUTH, and on sleep the formula and gate thresholds) is removed from the
  four trackers' science tabs. It has one home, `evolution.html`.
- Measured in Chromium at 1280 and 390 wide (stubbed Supabase): no page errors, no horizontal overflow;
  logging a food writes the same storage key as on the standalone page.
- Nutrition's water cups are removed: water is logged on the water tab only. Nutrition shows today's
  litres against the water tab's goal (the cups assumed 2 L, the water tab defaults to 2.5 L).
- Nutrition's 7-day averages divided by 7 however few days were logged; now by logged days.
