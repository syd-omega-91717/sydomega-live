# Export left out Personal Context; deleting an entry kept its AI-readable copy

**Found** while writing `docs/life-profile/UNIFY_PLAN.md`.

- `omega-life-core.js` `exportAll()` read only the four `member_*` tables, so "Export everything" left out Personal Context
  notes, links, consent history and settings. It now includes them and pages every table (500 rows at a time).
- Deleting a goal or entry (Sky, My Life, Dreams, and their "erase all") left its copy in `omega_personal_context_items`,
  which an AI may read if the member had allowed it. `OmegaLife.removeCopies()` now runs first; if it fails, nothing is
  deleted. `dashboard.html` now loads `omega-life-core.js` for this.

**Checked:** `scripts/tests/test_life_copies.py` runs the real module against a fake client; a headless render deleted a
star on dashboard and My Life with the copy delete succeeding and failing. Not checked against the real database. No copies
existed there when this was written (`omega_personal_context_items`: 0 rows).

**Still not in the export:** `ai_memory` and the tracker pages.
