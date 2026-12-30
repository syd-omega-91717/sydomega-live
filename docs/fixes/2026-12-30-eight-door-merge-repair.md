# The eight-door branch: broken merge and menu rewrite repaired

- The branch's merge of `main` (532f4de0b) left `life.html` with the document twice and all six `i18n/*.json` unparseable. Redone from 54b976c3e.
- `nav.js` had quoted every `PS` key, so the tools that parse it read 4 money pages instead of the full set. Bare keys restored.
- Personal Context, Life, Income, Ledger, Subscriptions and two alias entries had left the menu. Restored.
- "INTELLIGENCE" was 105px wide in a 79px rail (measured). Rail labels use a 12px condensed face (59px with Rajdhani, 80px in the plain fallback).
