### Long games: phone jump-to-plan link (2026-12-21)

**Why.** On a phone, `game-omega-civilization` and `game-last-galactic-empire` collapse their two-column grid (`.oc-cols` below 900px, `.gl-cols` below 1000px) and the map column comes first, so the first action control starts at ~931px / ~995px. Heights add up (Civilization at 390px): crumb+padding 83, header bar 285, status 58, resources 128, map column 352 = 931. It is a layout order choice, not a defect; the map is the board. A header-wrap fix was trialled and made four of six pages worse, so it was dropped.

**Fix.** A phone-only (`max-width:700px`) "JUMP TO PLAN" / "JUMP TO THE CHARTER" link under the status line, with `id="oc-plan"` / `id="gl-charter"` on the controls panel. Nothing is reordered or hidden. Selector is `body a.oc-jump` / `body a.gl-jump` because a later shared sheet sets `display` on links and beat the page-local rule (first attempt showed the link at 1280px).

**CI catch.** `scripts/production-contract.py` read my `[id="oc-plan"]` CSS attribute selector as a second `id="…"` and failed with `duplicate id` on both pages (reproduced locally, then fixed by using `#oc-plan` / `#gl-charter`; contract now passes). A text scanner, not a parser: use `#id` selectors in page CSS.

**Verified.** Headless Chromium: at 390px the link is visible (display flex, 44px tall), no horizontal overflow, 0 page errors; tapping it puts the target panel at 82px from the viewport top (scrollY 903 / 967). At 1280px it is `display:none`. Gates: audit 0 critical / 8 warnings, check-inline-js clean, i18n-contract clean, registry matches, 2,792 unit tests OK (15 skipped), verify-runtime PASS (18 pages).

**Not done / not verified.** Not seen on a real phone. Link text is plain English like the rest of these prototype pages (no `data-i18n`), so it is not translated. Last Galactic Empire's 809px fleets panel is unchanged. The six `game-*` pages have no known real usage, so the value of this is unmeasured.
