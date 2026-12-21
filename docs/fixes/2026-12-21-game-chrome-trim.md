### Game pages: phone chrome trim, crumb label, Twelve Coins card art (2026-12-21)

**Why.** At 390px the six `game-*` pages pushed the first play control 371–1,061px down because the context rail and a tall topbar sat above it (headless Chromium measurement). The breadcrumb read "GAME TWELVE COINS" (slug prefix leaked from `nav.js` `injectWorkspaceRail`). Twelve Coins' card backs were a plain gradient, and its reduced-motion rule targeted a non-existent `.card`, so the flip was never disabled for reduced-motion users.

**Fix.**
- `css/omega-system.css`: at `max-width:700px`, `body[data-page^="game-"]` hides `.omega-context-rail` and trims `.topbar` block padding.
- `nav.js`: crumb label drops the `game-` prefix.
- `game-twelve-coins.html`: `.tc-back` is drawn as a coin (two engraved rings, glow) in pure CSS, zero assets and zero credits; reduced-motion rule now targets `.tc-card`.

**Verified.** First play control at 390px moved up 91px on all six pages (twelve-coins 462→371, zodiac-wars 527→436, origins 550→459, origins-bridge 464→373, omega-civilization 1059→968, last-galactic-empire 1152→1061). No horizontal overflow and 0 page errors on all six. Crumbs read TWELVE COINS, ZODIAC WARS, ORIGINS, ORIGINS BRIDGE, OMEGA CIVILIZATION, LAST GALACTIC EMPIRE. Desktop 1280px keeps the rail at `display:flex`. Screenshot of Twelve Coins at 390px confirms the new card backs. Gates: `node --check nav.js`, `audit.py` 0 critical / 8 warnings, registry and context-budget OK, 2,792 unit tests OK (15 skipped), `verify-runtime.js` PASS (18 pages).

**Not done / not verified.** Not seen on a real phone. Flipped-card faces were not re-screenshotted. Omega Civilization and Last Galactic Empire still start ~1,000px down for a reason not investigated. The Genesis intro curtain was not changed: it shows once per browser (`omega_genesis_seen`), so it only looked persistent in fresh-context harness runs.
