### personal-intelligence: consent cards printed the literal text null (2026-12-16)

**Why.** The page audit (`docs/PAGE_PRESENTATION_AUDIT_2026-12-16.md`) flagged the literal word "null" in the main column of `personal-intelligence.html`. A render with a text-node walker found 4 text nodes "null", each directly in a `div` inside an `.oli-consent` card (one per consent: AI personalization, web research, proactive alerts, sensitive-data). Cause: `omega-living-intelligence.js:14` called `make('div','',null)`, and `make` does `String(text)` for anything `!== undefined`, so `null` became the text "null" ahead of the label and description.

**Fix.** `make('div','')`: no text argument. One line.

**Verified.** Same render script before: 4 "null" text nodes; after: `[]`. `node --check` passes. A grep for other `make(...,null)` calls in tracked JS found none (the one hit is the untracked build copy under `public/`).

**Not done / not verified.** The sibling `make` helper accepts `null` silently; I did not change its contract, only the one caller. Only the signed-in stub state was rendered; the signed-out and real-data states were not.
