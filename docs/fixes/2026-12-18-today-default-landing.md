### Signed-in members opening the public page land on Today (2026-12-18)

**Why.** Sign-in (`account.html:390,514`) and the PWA `start_url` already went to `/dashboard.html`, whose default tab is TODAY (`dashboard.html` setTab fallback). The one gap: a signed-in member opening `/` saw the public marketing page.

**Fix.** `omega-landing.js` (loaded from `index.html` after the omega-morph block, which `test_omega_morph_contract` requires to come first; first written inline, which `csp-inline-ratchet` rejected on CI, so it was moved out) redirects to `/dashboard.html#today` when the existing `sb-<ref>-auth-token` is present with an unexpired `expires_at`. `/?landing` opts out. Signed-out, expired or unreadable sessions are untouched. No new storage key, no schema.

**Verified.** Headless Chromium, 4 cases: signed-out stays on index; fresh token navigates index -> dashboard.html#today; expired token stays; `?landing` stays; 0 page errors. `verify-runtime.js` PASS (18 pages), `audit.py` PASSED.

**Not verified.** A real approved account (the fake token has no profile, so bg.js then sent it to account.html, which is the existing approval behaviour). Real members mid-approval go dashboard -> pending via bg.js.
