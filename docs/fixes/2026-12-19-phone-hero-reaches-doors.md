### Phone dashboard: the doors reach the first screen sooner (2026-12-19)

**Why.** In calm view at 390×844 the "Where to?" doors, the platform's navigation, started at y=994, 150px below the fold. The hero above them was 551px: three rows of pills (`GATE SCHO`, `ELEMENT FIRE`, `AUTHORITY 5.3572`, metadata a newcomer cannot read and Profile already shows), a sentence ("Start with today's three, or pick a door below") that repeats the doors heading, and a 210px lion. Measured with the verify-in-browser harness, `mobile:true`, element tops from `getBoundingClientRect`.

**Fix.** `css/omega-calm.css`, inside the existing `@media (max-width:700px)` block and scoped to `html[data-omega-calm] body[data-omega-page="dashboard"]`: hide `.oeh-hero .calm-chips` and `.oeh-hero .oeh-sub`, cap `.oeh-art` at 110px (the lion stays, cropped to its face). Desktop and the non-calm view are untouched.

**Verified.** Same render after the change: hero 551 → 301px, doors heading y=994 → 744 at 390×844; 1280×720 unchanged (doors y=598, hero 252). `python3 -m unittest scripts.tests.test_phone_hero_reaches_doors` 3 tests OK.

**Not done / not verified.** The first row of doors still starts at about y=790, behind the 65px phone bar, so only the heading is on the first screen; the "Start here" mood card (204px) above the hero is the next candidate and was not changed. The pills are hidden, not moved: their content is not shown anywhere new on phones. Also measured at 360×640: the same trim applies (hero 301px) but the doors heading sits at y=744, far below that screen's 640px fold, so on small phones the doors still need a scroll; the 204px mood card above the hero is what is left to shrink. Not checked on a real device.
