# Phone header: Home, Sound and Music leave the title bar

**Asked.** Owner, 2026-12-23: shrink the phone layout.

**Change.** On touch devices up to 760px, `nav.js` hides the title bar's HOME (already in the bottom bar) and the
Sound and Music buttons, and adds Sound beside Music in the MENU drawer. BACK stays for the installed app.

**Correction.** An earlier report said the side menu takes a quarter of a phone screen. It does not: that test
emulated a narrow desktop window, where the rail is shown on purpose. Real phones already hide it.

**Evidence.** Headless Chromium with touch emulation at 390px, Supabase stubbed: Ladder's title bar went from about
220px to 148px; six pages show no HOME, Sound or Music in the bar and no sideways overflow; the drawer's Sound button
turns on and keeps the menu open. Desktop at 1280px keeps both buttons. Not tested on a real phone.

**Follow-up: tall title areas.** On touch phones the title bar now lays out as BACK and title, then the small controls
on one row; the subtitle is clamped to two lines; the decorative live dot is hidden. Measured at 390px on all 171
pages with a title bar, before and after: over 200px 42 -> 3, median 166 -> 134px, none taller, no new overflow.
Levels 237 -> 140px, Vault 250 -> 164px. Still over 200px: agent-network, cosmos, sculpture.
