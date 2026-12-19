# Life profile phase 3: read-only overview on My Life

**Request (owner):** "Continue with the next phase", after Phase 2 (My Life, PR #1778) merged.

**Scope chosen, and why:** the "statistics and advisor" step, done only as far as the data honestly supports. Family, contacts,
friends and money stay blocked on counsel (`docs/COUNSEL_BRIEF.md`). An AI advisor needs data first and a consent design, so it
is not started. This phase turns the member's own Goals and My Life rows into a plain summary, with no new table.

**Added:** `omega-mylife-overview.js` (CSP-clean, loaded by `mylife.html`) and a "Your overview" panel. It runs two SELECTs that
RLS already limits to the signed-in member, then applies fixed rules: open counts per section; entries past their own
"look again" date or due within 7 days; goals open past their target date; open entries untouched for 30+ days; counts of
finished goals and resolved entries; two clearly labelled suggestions (concerns with no needs; no open goals). A line appears
only when the rows support it. Below 3 entries it says there is not enough for a summary (§8.1 class 9: no figure the data cannot
back). **No migration, no flag, no write, no AI, no cross-member data, no network call beyond the two SELECTs.**

**Checked:** the pure `compute()` function in Node (empty, under threshold, every rule, null input), and in headless Chromium on a
fake client: data, empty and select-error states render the right text, 0 page errors, DOM built with `textContent`.

**Honest limits:** rules are thresholds I chose (30 days stale, 7 days soon, 3 entries minimum), not tuned on real usage. It
reads `updated_at`, which only changes on a status edit, not on a note edit via any other path, so "untouched" means "status not
changed". Not verified against production rows (none exist while both flags are false).
