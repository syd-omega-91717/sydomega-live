### Services: tiles on the first screen, unverified claims cut (2026-12-26)

**Why.** After the tile grid, the module strip, an empty 3D band and three tall request cards still sat above the services.
The Science and Architecture panels stated things nothing in the repo shows.

**Fix.** 3D band removed from this page. The request cards are one three-across row whose whole tile is the link. The
shared "Start here" strip moves below the tiles as "More modules". Cut: the Microservice Topology card (isolation, request
signing), "Each isolated", "no third-party integrations", "rate limiting". "PostgreSQL 15" is 17 (live project 17.6).
"Microservices" is now "services". On phones the recent-request lines are hidden; the count stays.

**Verified.** Headless Chromium, stubbed client, 360/390/1366: first service tile at 465/445/377px, 3 request tiles, 8
strip links, tapping a tile resolves to /consultancy.html, no overflow, no page error.

**Not done / not verified.** Live/pending/planned are still hand-declared. TLS, HSTS and the agent-persona text were not
re-checked. No real phone.
