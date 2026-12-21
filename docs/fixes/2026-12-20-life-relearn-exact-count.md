### LIFE: verified-learning count is an exact count, not the 20-row slice (2026-12-20)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

Codex review of the core strip (#1797) found that `#relearn-count` and the strip's relearn tile counted `verifiedLearning`, which is
filtered from a `task_completions` query capped at `.limit(20)`. A member with more than 20 completions saw an undercount, or
"none yet" when their verified rows were older than the latest 20. The bug predated the strip: the older `#relearn-count` tile
read the same slice. Both now read a separate `select('id',{count:'exact',head:true}).gt('points_earned',0)` query; the 20-row
slice still feeds the visible list. If the count query fails the tiles show an em dash rather than a made-up number.
Verified: `grant-contract`, `schema-dictionary` and `silent-failure-detector` pass; a render at 390x844 shows 0 page errors and no
overflow. Not verified: the harness's Supabase stub cannot return a count above 20, so a member with more than 20 completions was
not rendered; the query shape matches `analytics.html:301`, which already counts `task_completions` the same way.
