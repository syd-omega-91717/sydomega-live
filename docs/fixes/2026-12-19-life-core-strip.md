### LIFE gets one core strip: origin, relearn, stamina (2026-12-19)

**Why.** The owner asked for "the relearn, the stamina, the origin and the continent" to be one body, not separate features. They already existed on `life.html` as three unconnected cards far down the page (IDENTITY → sign/element, MANA → capacity, RELEARN → verified learning), with the first at y=1354 on a 1440×900 render. The word "continent" has no meaning or data in this repo (`grep -rli continent` hits only story text, `gaming.html` and `stoic.html`), and "stamina" exists only as the Origins game's player stat.

**Fix.** `life.html` gets a `#life-core` strip directly under the page header with three linked tiles: ORIGIN (`profiles.sign · element`), RELEARN (count of verified learning rows), STAMINA (Mana total /100). `omega-life.js` fills them from reads the page already makes (`profile`, `verifiedLearning`, `mana`), so there is no new query and no new data. A missing value stays an em dash. `omega-life.css` styles it: three columns on every width, 44px+ tap targets. `OMEGA_TAXONOMY.md` §9 records the readings of "stamina" (= calculated Mana) and "continent" (no source; none computed or drawn) as pending, per §9 of CLAUDE.md.

**Verified.** Headless render of `life.html` signed in: 1440×900 strip at y=557, tiles 399×95; 390×844 tiles 99×76, `scrollWidth` 390, 0 page errors, values "Aries · fire", "none yet", "0/100" from the harness stub. `python3 -m unittest scripts.tests.test_life_core_strip` 4 tests OK.

**Not done / not verified.** No continent is computed: mapping `profiles.country` to a continent would add a table nobody defined, so the owner decides first. Not checked against a real member's data (the harness stubs Supabase). The strip does not yet link the Origins game or the dashboard.
