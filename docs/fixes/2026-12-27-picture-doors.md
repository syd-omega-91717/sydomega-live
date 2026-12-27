### Three hubs become picture doors; nine pages no longer start below the sidebar on phones (2026-12-27)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**What.** `order.html`, `intel.html` and `govern.html` were grids of paragraphs and internal notes. They now show
existing artwork with one name per destination. All 10 + 19 + 16 links remain; each old sentence is the link's
`title`. The hero paragraphs and the "consolidation rule" / "navigation rule" / "IMPORTANT" notes are removed.
Intel's substrate counts moved under "Records & sources"; its search box stays. Prediction keeps "Forecast, not fact".

**Found on the way.** Nine pages with `<aside id="omega-side">` directly before `<main>` (archive, ascend,
characters, govern, intel, invest, manga, order, saga) began a full screen down at 390px: `css/omega-system.css`
makes `body` a column there and the rail is `100vh`. Before: `main` top 768-776px on all nine. After: none over 500px.

**Measured** (headless, stubbed Supabase, 1366px): visible words order 207 → 65, intel 228 → 88, govern 233 → 78.
No broken images, horizontal overflow or page errors at 390, 800 and 1366. Not checked on a real phone.
