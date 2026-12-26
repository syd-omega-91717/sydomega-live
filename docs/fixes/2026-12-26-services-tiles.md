### Services page: 21 stacked cards became one tile grid (2026-12-26)

**Why.** On a 390px phone `services.html` was 6,004px tall; the 21 cards alone were 3,723px, and a Status Board tab listed
the same 21 names again. No card linked to the page that does the thing.

**Fix.** `omega-services-catalog.js` (replaces the page's inline script) draws 21 icon tiles. A tile opens its
description, status and a link to its page (GATEWAY and NFT have none). Status chips filter and replace the KPI row and
the Status Board. Architecture, Science and the live registry check are three closed panels, text kept. Request cards are
compact rows on phones. "Vercel CDN" corrected to Cloudflare Pages. Removed from view: the per-card number line and the
321,489 KPI (the figure is still in Architecture).

**Verified.** Headless Chromium, stubbed client, 360/390/1366 wide: 21 tiles, no horizontal overflow, no page error,
tile opens with its link, PENDING shows 4. Height at 390: 6,004px before.

**Not done / not verified.** Live/pending/planned are hand-declared, not measured. Science text claims "cryptographic
request signing" and isolated microservices; neither was verified. No real phone; live site not checked.
