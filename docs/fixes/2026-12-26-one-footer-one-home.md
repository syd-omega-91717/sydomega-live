### One footer and one Home button on every page (2026-12-26)

**Why.** `omega-ui.js` added a footer (page name, authority formula) plus a copyright line, and `omega-legal.js` added a
second copyright line with Terms, Privacy and Compliance. The rail had a house button directly above the HOME entry.

**Fix.** Removed `injectFooter()` and `injectCopyright()` from `omega-ui.js`; `omega-legal.js` is the one footer. In
`css/omega-system.css`, a page's own `.lf` label spans are hidden (still in the source); spans with an id stay. Removed
the duplicate Home button in `nav.js`.

**Verified.** Headless Chromium, stubbed client, 1366x800. Before: 2 "All rights reserved" on mylife, services, orrery,
queue, worlds, studio-library, vault, privacy. After: 1 on each. Formula in a footer: mylife, services, orrery, privacy
before; none after. `#q-ts`, `#wd-foot`, `#sl-foot` still visible. The formula is still on analytics/search/evolution.

**Not done / not verified.** Dashboard and journal showed no visible footer before and after. No real phone, and the live
site was not checked.
