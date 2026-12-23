# Ladder: one view picker instead of two tab rows

**Asked.** Owner, 2026-12-23: too many rows of tabs.

**Change.** A grouped `omega-panels.js` mount now shows one row: "The Climb" and a picker that opens the 20 views by
group. Inside Ladder the hosted page's title bar and "open full page" link are hidden; a feature-flagged page keeps
its title bar.

**Bug fixed.** Since the tabs shipped, `data-omega-flag` content loaded into a panel was never scanned by
`omega-flags.js`, so it stayed hidden with the flag on or off. `omega-panels.js` now scans after inserting.

**Evidence.** Headless Chromium, Supabase stubbed, 1280 and 390px: all 20 views open from the picker with no page
error or sideways overflow; Escape closes it; `#kings` deep-links. My Quests and Cosmetics show the dormancy notice
with the flag off and their forms with it forced on. Not tested against the live flag or a real phone.
