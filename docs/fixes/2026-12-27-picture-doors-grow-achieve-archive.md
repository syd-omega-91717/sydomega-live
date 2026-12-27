### Grow, Achieve and Archive become picture doors (2026-12-27)

**What.** `ascend.html`, `achieve.html` and `archive.html` were grids of link cards with a sentence each. They now use the
`.odoors` pattern from `order.html`. All 19 + 17 + 10 links remain; each sentence is the link's `title`. The hero
paragraphs, truth chips and boundary notes on these three pages are removed. `achieve.html` also gets
`.shell>.main{flex:1}`: its column had shrunk to its content, two doors wide on a desktop.

**Not changed.** `invest.html`. Its card sentences are disclosures pinned by `test_invest_hub_copy.py` and
`test_finance_hub_truth_contract.py`; a `title` is not visible on a phone.

**Measured** (headless, stubbed Supabase, 390px), visible words in `main`: ascend 305 → 137 (the rest is the live state
panel), achieve 356 → 42, archive 160 → 32. No broken images, horizontal overflow or page errors at 390 and 1366.
Not checked on a real phone.
