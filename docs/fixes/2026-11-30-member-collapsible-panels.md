### Member-collapsible panels on the dashboard (I19 / blueprint 168) (2026-11-30)

**Why.** The 2026-11-23 re-check of blueprint 168 measured that the platform's density profiles move page height by 0-0.2%, so a CSS density switch would do almost nothing; density changes when panels are shown or hidden. The dashboard home surface and command wall are 13 headed boxes with no way for a member to hide any of them, and no collapse state existed anywhere in the client.

**Fix.** `omega-collapse.js` (new): any element marked `data-collapsible="<id>"` with a heading child gets a labelled toggle button (`aria-expanded`, `aria-label` "Hide/Show <heading>"). Collapsing hides everything but the heading (`:36`), so a panel can always be reopened. Nothing starts collapsed. The choice is stored as `omega_collapsed` `{id:true}` (`:18`) only if `localStorage` accepted the write (`:77`), and `omega-member-state.js:121` lists the key in `SKIP` (a layout preference of one browser, like `omega_text`). `dashboard.html` marks the 9 home boxes and 4 command-wall boxes and loads the script (`:14`); the hero and the profile box have no heading and are not marked. `scripts/tests/test_collapse.py` (15 tests).

**Verified.** Headless Chromium, `.claude/skills/verify-in-browser` harness, 1440x1300:
- 13 buttons rendered, each 44x44; heading heights identical with and without the button (the button is out of flow).
- Click collapses (news box 87 -> 52 px, body `display:none`), `omega_collapsed` = `{"oeh-news":true}`, survives a reload, Enter on the focused button reopens it and the key is removed.
- The 3-D ascension panel collapsed at load then expanded: canvas 266x180 (not a zero buffer).
- Four home boxes collapsed took the home surface from 860 to 766 px.
- Label bug found by the wall scenario ("Show Live and dormant−", the button's own glyph read back into the name) fixed and re-run: "Show Live and dormant".
- A section-sign icon shrank to nothing in the narrow agents heading; fixed with `flex:0 0 auto`, re-rendered.
- 5 planted faults (write result ignored, heading hidden too, starts collapsed, mirror skip removed, `innerHTML`) each fail a test; restored, 15/15 pass.
- 0 page errors.

**Also fixed (not this feature's, found because the runtime gate failed on this page).** `dashboard.html` had two elements with `id="tab-science"`: the tab button (`:228`, added by 61ee36662 as the target of `aria-labelledby` at `:676`) and the unreferenced inner `.tab-pane` (`:502`). `OMEGA_REQUIRE_BROWSER=1 node scripts/verify-runtime.js` failed `dashboard.html` and `account.html` with `duplicate ids: tab-science` on `origin/main`'s own file (2 occurrences there too). The pane was renamed `tab-science-pane`; nothing in `*.js`, `*.css` or the tests references the old pane id. A scripted scan of the page now finds 0 duplicate ids.

**Not done / not verified.** Dashboard only: no other page carries the markup. The owner's call on which boxes may collapse was not asked, so every headed box is collapsible. In the command wall the four boxes share grid rows, so collapsing one does not shorten the row while a sibling is taller (measured: 345 px unchanged). The `omega_collapsed` mirror exclusion is pinned by a source test; the mirror itself was not exercised. Not run on a phone-width viewport. English-only labels.
