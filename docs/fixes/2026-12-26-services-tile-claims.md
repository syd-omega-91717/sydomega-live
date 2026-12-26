### Services: Auth and Gaming tiles described what the code does not do (2026-12-26)

**Why.** The Auth tile named OAuth; no `signInWithOAuth` or `signInWithIdToken` call exists in client code. The Gaming tile
named a "12-game engine" and NFT minting; nothing mints, `omega-arcade.js` defines six games, and `gaming.html` marks its
catalogue "not hosted".

**Fix.** Both descriptions rewritten in `omega-services-catalog.js`. Auth's OPEN link now goes to `profile.html`, where the
two-factor panel (`data-omega-mfa`) is; `security.html` only sends the member there.

**Verified.** Source search for the calls above; `auth.mfa.enroll({factorType:'totp'})` in `omega-mfa.js`; six `tagline:`
entries in `omega-arcade.js`. Not checked: the Supabase project's provider settings, and the Live/Pending labels, which are
still hand-declared.
