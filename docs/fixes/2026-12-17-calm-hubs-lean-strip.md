# Calm hubs: no duplicate module list where the page already shows its own cards

**Found (measured, headless render, signed-in stub, 1440px):** after the Calm hub strip shipped, `order.html` showed the
strip's tiles (Family, Approvals, Sovereigns, Control Deck, Heritage, Bloodline, ...) directly above its own ten titled
cards naming the same modules. Ascend (19 own cards) and Invest (14) do the same further down the page.

**Fix:** `omega-calm-hubs.js` compares the strip's names with the titled cards the page itself renders (visible
`main a[href]` holding a heading, outside the hub bands). When at least 6 match and at least 70% of the shown tiles are
covered, the strip collapses to its "All N modules" control (`.calm-hub-lean`) and the page's own cards stay, since they
carry the descriptions. Names are compared, not hrefs: the strip proxies `?omega_module=` links.

**Verified:** order, ascend, invest lean; cosmos, life, vault, intel, govern, achieve, profile, services keep 5-8 tiles;
media and sovereign-ai have no strip and keep their original bands. 0 page errors, no horizontal overflow at 1440 and
390. A first threshold (50%, no visibility test) collapsed govern too and counted hidden links; both tightened.

**Not done / measured:** a 240-page height sweep (Calm on, 1440px) shows the tallest pages are catalogs
(`movies` 12.7k px, `omega-platform-navigator` 11.3k, `world` 6.7k, `chronicle`, `sculpture`, `income`, `media`).
No generic fold was applied to them: a catalog's length is its content.
