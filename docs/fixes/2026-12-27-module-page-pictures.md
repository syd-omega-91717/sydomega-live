### Module pages open on their door's picture (2026-12-27)

**What.** `injectDoorPicture()` in `nav.js` now also puts a slim strip of the door's art on the module pages, not only
on the door pages. `pictureHost()` skips containers that hold the sidebar or lay out in a row.

**Measured** (headless, 390 wide, stubbed Supabase, 230 pages): 9 pages had the picture before, 202 after; no
horizontal overflow, no new page errors. HOME, signed-out and system pages are excluded, pages that already open on a
picture are unchanged, and pages that redirect a test member were not seen. No wording changed.
