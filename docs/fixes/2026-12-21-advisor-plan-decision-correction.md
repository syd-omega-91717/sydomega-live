### ADVISOR_PLAN decision recorded as new when option A was already built (2026-12-21)

**Why.** PR #1804 added a "Decision (2026-12-21): the owner chose A" block to `docs/life-profile/ADVISOR_PLAN.md` that listed member-initiated "Share with the advisor" as future work. Codex flagged it (P2). `omega-life-core.js` `share(key,row)` already existed, built 2026-12-18, when option A had already been chosen further down the same file. I had read only the head of the file, so the document claimed a pending decision and an unbuilt feature that were neither.

**Fix.** `ADVISOR_PLAN.md`: the heading and the "until the owner picks" sentence now say RESOLVED 2026-12-18; the wrong block is now "Confirmed again (2026-12-21)", which adds nothing new and restates the standing rules (people and check-ins never copyable, the context graph is the only AI-readable layer, money stays out until counsel answers `docs/COUNSEL_BRIEF.md`). The `today-default-landing` entry no longer says decision A was recorded then. `nav.js` comment "SIX DOORS" now says seven doors (comment only).

**Verified.** Production check via Firecrawl `maxAge:0` on the merge commit's build: `omega-returning.js` serves 200 and its `<script>` tag is in the rendered landing HTML; folded directory, 26px headline minimum and the removed sections are live. `node --check nav.js` clean.

**Not done / not verified.** "OPEN TODAY" and the `enter.html` redirect need a real signed-in session and were only exercised against a stubbed client (it fails closed on a fake session). No member has been through it.
