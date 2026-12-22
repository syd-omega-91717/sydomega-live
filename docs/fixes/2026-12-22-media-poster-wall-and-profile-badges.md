# Media film wall and Profile achievements

**Media.** The 12 film concepts were full cards stacked one per row on a phone (grid 6941px at 390px wide).
Closed cards now show art and title only, two per row; tapping a poster opens its description, tags and concept
reel, tapping again closes it and pauses the reel. The nine render-pass cards are folded under one summary.
Measured in the harness at 390px: film grid 6941px to 1792px, page about 14000px to 7555px.

**Profile.** Badges are a compact grid (2644px to 1072px at 390px). Unearned badges draw a still, dimmed
symbol instead of an empty box. Earned state now comes from the member's own `trophies`, `medals` and
`certificates` rows matched by number; it used to light the first N badges from a count. A failed read says so
and is not shown as "nothing earned". Names fall back to the key when `i18n.js` has not loaded yet.

Not verified: either page against real member data (the harness returns no rows, so no earned badge was rendered).
