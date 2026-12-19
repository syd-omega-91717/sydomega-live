### Life profile phase 7: Your life today panel in the dashboard TODAY tab (2026-12-18)

**Why.** The member's life file (goals, entries, check-ins, people) could only be seen by opening My Life and Dreams, and nothing said what needed attention today. The dashboard already owns "Today" (`dashboard.html` `#l-today`; `config/page-cores.json` core "command"), so a new page would have duplicated it.

**Fix.** `omega-life-today.js` plus a hidden `#ltd-panel` at the top of the TODAY tab and one script tag. Rules: missing check-in (only if the member has any), goals due within 7 days or overdue, look-again dates reached, people past their own cadence; max 3 per kind. Read-only, four SELECTs that RLS already limits to the member; no writes, no AI. Hidden when there are no rows or when all four reads fail. DOM by `textContent`, fixed link paths. No schema, flag, migration, nav or page-registry change.

**Verified.** Node: `build()` excludes done, undated, out-of-window and cadence-less rows and caps at 3. Headless Chromium on the real `dashboard.html` with a fake client: no rows -> panel hidden; rows -> 3 lines with correct links; all reads failing -> hidden; a goal titled `<img onerror=...>` rendered as text, `window.__xss` never set; 0 page errors, no horizontal overflow in any run.

**Not done / not verified.** Not run against real rows (none exist; flags are false), so nobody sees the panel yet. The 7-day window and cap of 3 are my defaults. No alerts or notifications.
