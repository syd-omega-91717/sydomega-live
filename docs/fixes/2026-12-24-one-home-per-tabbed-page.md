# One home for 88 pages, and hub tools that were invisible in Calm mode

**Date:** 2026-12-24.

## Found
- 88 pages already open as a tab inside a hub, and each still opened as a separate screen from its own address.
- On seven hubs the tab area (`#hub-tools`) was `display:none` in Calm mode, which is the default. Opening a tool by
  address showed nothing: in a browser run of the first redirect, 61 of 88 landed on a hub with no tool visible.

## Changed
- `bg.js`: those pages' own addresses now go to the hub tab. No file is deleted; the tab reads the same file.
  Not redirected: an address with `?query` or `#anchor`, framed pages, Calm off, `omega_onehome='0'`, and automated
  browsers unless they set `omega_onehome='1'`, so the existing render and canvas checks still test each page directly.
- `css/omega-calm-hubs.css`, `omega-panels.js`: the tool area shows while a tool is open.
- `omega-calm-hubs.js`: the open tool sits under the tile strip; a tile opens it by address instead of unfolding every menu.
- `omega-panels.js`: "Open full page" uses `?full=1`.
- `scripts/tests/test_one_home.py`: the redirect table must equal the tab lists.

## Verified (stubbed Supabase, headless Chromium)
All 88 addresses, at 1280px and 390px: reach their hub tab, no page error, no sideways overflow, no load-failure
message, and at 390px the tool is on the first screen. Tile tap, close and reopen on govern, achieve and intel.

## Not verified
Production, a real member's data, and using each tool's forms inside the hub after arriving by redirect.
The 215 pages the registry calls hostable were not re-measured; only the 88 already tabbed moved.
