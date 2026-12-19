### Life profile phase 6: one registry (life core) for whole-file export/erase and AI scope (2026-12-18)

**Why.** Each life-profile section carried its own table, flag, export and erase code. `mylife.html` had a button labelled "Erase everything" (`omega-mylife.js:119`) that erased only `member_profile_items`, leaving goals, check-ins and people, so the label overstated what happened. There was also no single place to say which data may ever go to an AI.

**Fix.** `omega-life-core.js` declares the four sections once and powers a "Your whole life file" panel (`mylife.html`, ids `lc-*`, task ids `mylife.all.export/erase`). Export refuses to write a file if any section cannot be read. Erase deletes per section, checks `.error` on each and reports which were and were not erased. `member_people` is marked `never_ai`; `OmegaLife.aiScope()` returns `[]` because no advisor exists. The per-section button is relabelled "Erase this section". No schema, migration, flag or Edge Function change. Design for the advisor is `docs/life-profile/ADVISOR_PLAN.md` (design only).

**Verified.** Headless Chromium with a fake client holding rows in all four tables: all ok gives "Exported 4 sections" and a file with keys goals/items/daily/people, then erase leaves 0/0/0/0; a read error on daily gives "Could not read: Daily check-ins" and no download; a delete error on people reports "NOT erased: People in my life" with that 1 row still present; 0 page errors in all three runs.

**Not done / not verified.** Not exercised against real Supabase rows (none exist; flags are false). The advisor, alerts, Today surface and money are not built.
