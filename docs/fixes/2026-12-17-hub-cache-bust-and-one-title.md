# Hub assets were pinned immutable (calm panel may never have reached browsers) + one name per place (2026-12-17)

## 1. Cache-bust (a defect in the previous change)
`_headers` serves `/omega-domain-hubs.js` and `/omega-domain-hub.css` as
`Cache-Control: public, max-age=31536000, immutable`, and `bg.js` loads them as
`...?v=20261118-hubs-v1`. The calm-by-default panel (#1771) edited both files and left that
string unchanged, so any browser or edge cache holding the `v1` URL keeps the old panel for up to
a year. Bumped both strings to `20261217-hubs-v2` in `bg.js` (lines ~3461, ~3470) and in the test that
pins them (`scripts/tests/test_omega_domain_hub_workspaces.py`).
Rule going forward: any edit to either file needs a new `?v=` in the same change.

## 2. One name per place
The dashboard's first screen named one place three times (page `<h1>` "COMMAND", mission bar
"HOME · COMMAND BRIDGE", panel "Command — Unified Workspace"). On pages whose `<main>` has no left
padding the `<h1>` also sat flush against the sidebar rail. The `<h1>` is now visually hidden (still in
the DOM and accessibility tree; not `display:none`) on five pages: dashboard, profile, cosmos, vault,
services. sovereign-ai is excluded on purpose: its panel says "Arena", so the heading is the only place
the member sees "Sovereign AI". Without `:has()` support the heading just stays visible.

## Evidence (headless Chromium, signed-in stub, 1280x800)
- Dashboard first content block: y=401 -> y=337 (-64 px).
- 14 hub pages x {1280, 390}: 0 horizontal overflow, 0 page errors, `<h1>` present on all.
- `<h1>` painted: false on the five listed pages, true on sovereign-ai (checked).
- `contract-suite.py` 106 gates / 0 failing, `audit.py` PASSED, `check-inline-js.py` clean,
  `omega-registry.py --check` OK, `context-budget.py` within budget, `node --check bg.js` clean,
  41 hub / cache-header / production-smoke unit tests OK.

## Tried and reverted
Folding the status strip into the mission bar: it wrapped to two lines, so height went 84 -> 89 px.
Not shipped.

## Not done / not verified
- Not rendered on the live site or with real data; the stub backend proves wiring only.
- The full ~2,749-test unit suite and `verify-runtime.js` were not run locally; CI covers them.
- 8 of the 14 hub pages keep a painted `<h1>` (it sits inside another container there); the change is uneven.
- Cloudflare's edge may still hold the old `v1` URLs; the new `v2` URL avoids that.
