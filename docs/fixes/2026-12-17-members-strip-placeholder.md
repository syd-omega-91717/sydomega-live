# Members strip showed an unmeasured 0 as a member count (2026-12-17)

**Class:** CLAUDE.md 8.1 class 9 (fabricated data rendered as fact).

**Defect.** `omega-realtime.js` counted members with a direct `profiles` read and wrote
`_onlineCount = r.count || 0`. A failed read, or one limited by RLS, has `count: null`, so every
`[data-live-members]` node (the dashboard strip "MEMBERS" and the "ACTIVE MEMBERS" KPI) was animated
to `0`. `omega-live.js` reads the same nodes from `omega_dashboard_public_metrics` and correctly shows
a dash when the figure is unknown, so the two writers disagreed and the realtime one could overwrite it.

**Fix.** `omega-realtime.js` now reads `omega_dashboard_public_metrics` (same source as
`omega-live.js`), writes only when `ok === true` and `approved_members` is a finite number, and
otherwise writes nothing. `_onlineCount` starts `null`, not `0`; `OmegaRealtime.members()` returns
`null` when unmeasured. No other module reads it (grep: only the emit inside the same file).

**Evidence.** `scripts/tests/test_omega_realtime_members.js` (3 cases: error, missing data, real 7).
Run against the pre-fix file it fails: `0 !== '--'`. Run against the fix: `3/3 ok`.
`audit.py` PASSED, `contract-suite.py` 106 gates / 0 failing, `check-inline-js.py` clean,
`silent-failure-detector.py` clean, `omega-registry.py --check` OK.

**Not done / not verified.** The page was not rendered in a browser for this change and the RPC was
not called against the live database; the test uses a stub client. The status text "AWAITING SIGNAL"
(`updateHealthLight`) is a measured state, not a placeholder, and was left alone. The test is not wired
into CI (nothing runs `scripts/tests/*.js` there); it runs with `node`.
