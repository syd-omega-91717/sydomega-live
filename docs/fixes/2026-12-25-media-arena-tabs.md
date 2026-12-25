# 26 more pages open inside their hub: media, arena, archive and others

**Date:** 2026-12-25.

## Changed
`PANELS` and bg.js's one-home table gained 26 pages: media (8), arena (5), achieve (3), intel (3), archive (2: charter,
sigil), cosmos (2), ascend (1), services (1), order (1). The arena and media exclusion recorded on 2026-11-15 was a
choice, not a failed measurement. Vault, invest, profile, KYC, contracts, health and role-gated pages stay link-only.
media.html has no `<main>`, so the picker now accepts `[role=main]`; its bare-`nav` style squashed the Calm tile strip,
fixed in `css/omega-calm-hubs.css`.

## Left out, measured
`gaming` (a control in the tab left the hub), `project-studio`, `creator` (their tab panes stayed empty),
`pantheons` (its ring stayed empty).

## Checked (stubbed Supabase, headless Chromium)
Each page against its own standalone page: no new page error, the page's own ids present and filled, same storage keys.
The method passed six tabs already in service first. At 390px: every heading, button and label in each file appears in
its tab, on the first screen, no sideways overflow. Tile strip on media has no clipped names with the real fonts.

## Not checked
Production, real member data, submitting forms inside a tab, an owner account.
