### The saga page claimed to be the dashboard: generic value-layer fallback, and the production check of THE TWELVE GATES (2026-11-29)

**Why.** After #1633 merged, the production check read the live page and found, above Episode 1, a panel saying "THIS SURFACE: COMMAND. Navigate the Omega platform... PROOF: LIVE, navigation and platform shell". `omega-value-layer.js` takes a page's record from `config/omega-value-layer.json` and falls back to `default` when there is none. Only 24 pages had a record, so `saga.html` inherited the dashboard's description and a `LIVE` state: a false claim about itself (cf. `CLAUDE.md` §8.1 class 9). The same fallback applies to most of the 239 pages today (for example `characters.html` renders the identical generic panel); that is pre-existing and was not changed here.

**Fix.** `config/omega-value-layer.json`: a `saga` record (realm `universe`, a purpose and value that describe the page, `next` pointing to `/characters.html`, and a proof line of `PARTIAL: Episode 1 of 12 is released and the Gate 1 trial is playable; later gates are sealed`). The module picks the state by scanning the text for the first state word in a fixed order beginning with `LIVE`, so the proof line must not contain the word "live" anywhere; the first draft did and would have rendered `LIVE`. `scripts/tests/test_saga.py::ValueLayer` pins that the record exists, resolves to `PARTIAL` by the module's own rule, and links to a real page.

**Production check of #1633 (run 2026-11-29 09:19 UTC).** `Vercel Production` on the merge commit `85f53bd`: success. `/.well-known/omega-release.json` reports `85f53bd`, so production serves the merge. `/saga.html` returns 200 with the real page (Episode 1 scene 1, 12 gate cards with Gate 1 open and 11 sealed, the Strike section, side stories, the slate). `/omega-saga.json` returns 200 as JSON.

**`/.mcp.json`, located but not cleared.** `www.sydomega.com/.mcp.json` and `sydomega.pages.dev/.mcp.json` both return 404, so the current deployment does not contain the file (the build excludes it, see the 2026-11-29 deployed-dev-files entry). Only the apex `sydomega.com/.mcp.json` still returns 200, so a stale cached copy at the apex edge is the likely cause. `_headers` sets no cache rule for `.json`, so the cause of its long life is not known from here. It holds a Supabase project ref and an MCP URL, no token.

**Verified.** Real Chromium: the saga page's panel text is the new record with state `PARTIAL`, no page errors. `test_saga` and the contract suite pass.

**Not done / not verified.**
- **The apex `/.mcp.json` copy still needs a one-URL cache purge in Cloudflare**, which cannot be done from here. If it is still served after a purge, the cause is something other than a stale cache.
- The generic fallback on the other ~214 pages is untouched; whether that panel should say something truer for them is a product call.
- Everything in `/omega-saga.json` is public by design: the "sealed" gate cards hide later characters in the interface only, and the want, wound, flaw and line of all twelve are readable in the JSON by anyone. This is a spoiler guard, not a secret.
