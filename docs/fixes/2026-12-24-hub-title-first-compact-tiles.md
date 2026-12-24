### Hubs: title first, one compact tile strip, content on the first screen (2026-12-24)

**Why.** In Calm view (the default) `omega-calm-hubs.js` inserted its tile block, 494px tall, *above* each hub's own title. Below it came a title bar carrying internal codes ("12×12×9×9×9 = 104,976", AUTH score, header widgets) and a 220px 3-D band, so content began about one 900px screen down (headless render of `vault.html`, `cosmos.html`, 1440×900).

**Fix.** The strip is inserted after the hub's header and is one row on desktop, four per row on phones; the duplicate emblem art is dropped. In Calm only, a hub title bar keeps its title and Home/Back, and the signet stage is 140px. Distinct icons for subscriptions, marketplace, ledger, physiology and nutrition (three tiles shared a wallet, two a book). `ascend.html` had no rules for `.hero`/`.truth`/`.sec`/`.grid`, so its title touched the screen edge and its status labels ran together. Calm off restores the header widgets. No page, link or feature is removed.

**Verified.** Headless Chromium with the stubbed Supabase, 1440×900 and 390×844, before and after, on the hub pages.

**Not verified.** No real member, no production render, no usage data on whether anyone relied on the hidden header widgets while in Calm view.

**Review follow-up.** The new unscoped `auto-fit` rule overrode the phone column count, so a 390px phone showed two tiles per row. The phone rule now states four; checked at 360 and 390 on the hub pages, with no mid-word breaks or horizontal overflow.
