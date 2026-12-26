### The weekly life block speaks seven languages; a test guards the load order that hid it (2026-12-26)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Swept.** All 241 root pages in headless Chromium, recording reads of shared globals before they exist. Apart from the two
faults fixed in the previous entry, each early read examined retries until the dependency arrives.
**Changed.** The weekly review's life block and its heading are translated, and re-drawn on a language change. Lines are worded
"label: number" so no language needs a plural rule. `scripts/tests/test_scripts_before_bg.py` fails when a script loaded
before `bg.js` uses `OmegaSB` without waiting for `DOMContentLoaded`; it fails on the file as it was before the fix.
**Verified.** Stand-in database: Arabic, French and English render. Translations are model-written.
**Limit.** The test reads source. It cannot see a module that waits for the wrong thing.
