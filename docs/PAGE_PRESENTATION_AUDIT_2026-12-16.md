# Page presentation audit — 2026-12-16

Rendered every root page (241) in headless Chromium at 1280x800, signed-in stub, from `main` at `ededb60`. Raw numbers: `docs/page-presentation-audit-2026-12-16.csv`. Script: `.claude/skills/verify-in-browser/harness/presentation-audit.js`.

## What this is and is not

A measurement of what varies between pages, plus a visual check of the weakest ones. "High specs" was not defined by the owner, so this does **not** score pages against a target; it ranks them and says where the numbers are weak. It proves nothing about production: Supabase is stubbed, Google Fonts is blocked, and every figure is one render per page.

## Platform-wide (identical on every page, so not a page problem)

| measure | result |
|---|---|
| uncaught page errors | 0 of 241 |
| horizontal overflow at 390 px | 0 of 241 (measured in the first run; the second run did not repeat it) |
| running animations | min 5, median 11 — motion is present everywhere, from the shared ambient layers |
| requests per page | median 203, max 250 |
| decoded weight per page | median 2.5 MB, max 4.5 MB |

Request count and weight are nearly flat across pages, so they come from `bg.js` loading the shared modules, not from page content. A page with 300 characters of text costs the same as one with 9,000. This is the largest single cost and no per-page edit changes it (`docs/DETERMINISTIC_SCRIPT_PIPELINE_PHASE1.md` is the existing work on it).

## Defects found (confirmed in code or render)

1. **`omega-data-observatory.js:24,33` prints "undefined" and labels it "OBSERVED ZERO".** `card()` does `String(value)` with no null check, and `Number(undefined) > 0` is false, so a missing read-model column renders as an observation of zero. It never reaches the "GAP" list either, because `Number(undefined) === 0` is false. This is §8.1 class 9 (fabricated data shown as fact). Trigger in this audit was the stub returning an empty row; in production it needs a column absent from `omega_platform_product_reality` or `omega_member_product_reality`, which was not checked. Not fixed here.
2. **`personal-intelligence.html` renders the literal text "null"** three times in its main column. Source not traced; unconfirmed whether it is a stub artifact.

## Weak on the numbers (not defects)

- **182 of 241 pages have no imagery in the first viewport.** They open on cards or text over the ambient background. Pages that do open on art (`movies`, `characters`, `index`) read very differently in the screenshots.
- **50 pages use none of the shared card primitives** (`.card`, `.kpi`, `.glass`). Twenty of them carry 1,000+ characters of text, e.g. `income`, `omega-platform-navigator`, `cosmic-ledger`, `sovereign-core`, `game-last-galactic-empire`. Page-local styling drifts; CLAUDE.md §4.1 says what a sweep does and does not safely change.
- **28 pages have 5 or more text nodes under 11.5 px.** Worst: `sovereign-core` 62, `visual-atlas` 47, `media` 44, `characters` 36, `graph` 30. About 110 more pages show exactly 1, which is one shared element, not page content.
- **8 pages are thin (under 400 characters):** `covenant`, `quest-progress`, `worlds`, `healthz`, `rune`, `control-plane`, `map`, `studio-library`. `worlds` and `studio-library` show an honest "UNAVAILABLE · EMPTY". `covenant` and `quest-progress` open on ambient art only in the first 800 px; what is below was not verified.

## Method errors caught during this audit

- The first run used a fresh profile per page, so the one-time Genesis intro (`bg.js:2879`) covered several pages at the 3.2 s mark and made them look thin. Re-run with `omega_genesis_seen` set and a 4.8 s wait; the numbers above are from that run.
- A "no hero" flag fired on 241 of 241 pages. That was correct, not a bug: `omega-identity.js` `hasHero()` skips any page that already has its own title bar. It was dropped as a metric.
- "Ambient canvases" and "1 small text node" were dropped as flags for the same reason: they are global.

## Not done

No page was changed. No contrast, tap-target or screen-reader measurement beyond what `verify-runtime.js` already gates. No comparison against a design spec, because none was given. Fonts are unmeasured.
