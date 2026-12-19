### Calm Today hides the four day-stat tiles until "Show more" (2026-12-19)

**Why.** Below the readiness ring, Calm Today showed four `.kpi` tiles (Day score, Priorities done, Planning streak, Focus sessions) that read "—", "0/0", "0d", "0" for a member with no data, repeating what the ring above already says. Rendered at 1440×900 (screenshot read); `dashboard.html:455-460`.

**Fix.** `css/omega-calm.css`: `#l-today:not(.calm-open) .kpi-row{display:none}` in the Calm scope. Nothing is deleted: the tiles and their IDs (`kpiDay` etc.) stay in the DOM, so `omega-today.js` still writes to them.

**Verified.** Headless render (`kpi.js`): closed state `.kpi-row` height 0, page 1968px, intent box at y=1519. After clicking "Show more on this page": tiles visible, page 3876px. `verify-runtime.js` PASS (18 pages), `audit.py` 0 critical / 8 warnings.

**Not done / not verified.** A member with real data may want those numbers at a glance; this hides them for everyone in Calm view, and I have no usage data to say whether anyone reads them (analytics are not on). Not measured: before-height of the page (estimate ~100px). Phone not rendered.
