### Today: one do-this-now card (2026-12-18)

**Why.** The Today tab opened on many equal tiles and no single next step. "Your life today" already computed what needs the member, but listed up to ten lines and stayed hidden without rows.

**Fix.** `omega-life-today.js` ranks `build()` lines (passed goal date 0, goal due soon 1, look-again 2, person 3, check-in 4) and a pure `pick()` returns the top one. `dashboard.html` gets `#dtn-card` above the panel: the top line plus one button. No life rows: "Start here / Log my mood" (existing `/mood.html`), worded as a suggestion, not as data. Rows but nothing due: "You are clear". The panel below now lists only the remaining lines and hides when none are left. If every read fails the card stays hidden. No schema, flag, Edge Function or write; reads only.

**Verified.** Headless Chromium with the four life tables stubbed, 5 cases: empty -> Start here/mood; overdue goal + person -> goal wins, person stays in the list; person only -> people; all clear -> You are clear; all reads failing -> card hidden. Card visible in Calm view at 1440. Gates: check-inline-js, audit, schema-dictionary, silent-failure-detector, i18n-contract, brand-glyph-check, verify-runtime (18 pages) pass.

**Not verified.** Real Supabase rows (flags are false, none exist); mobile layout; the card text is English only (not in `T_EN`, so i18n-contract does not cover it).
