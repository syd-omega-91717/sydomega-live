# Ideas to make the platform one body (proposals, not commitments)

Uncomfortable premise: 243 pages is a collection of features. "One body" means a few shared spines that every page plugs into.

## Spines (build these, then everything else reuses them)
1. **Life core** (started: `omega-life-core.js`). One registry for the member's own data: export, erase, AI scope, consent.
2. **Today** (one daily surface): pulls the day's check-in, due people, goals due soon, habits, learning item. Reads the same rules as the overview. Replaces visiting five pages.
3. **Ask** (one search/command box over the member's own life file and the platform): the nav's 200+ pages become reachable by intent.
4. **Alerts** (needs a delivery channel decision: in-app only first, then email via the existing weekly-digest function). Rules already exist (overdue contact, stale goal); alerts are just their output on a schedule.
5. **Timeline**: one chronological stream of the member's own events across sections (check-ins, goals completed, contacts logged).

## New ideas worth testing (each needs the owner's yes)
- **Weekly review:** a guided 5-minute page built from the member's own week (wins, struggles, what slipped, one plan). Output saved as a check-in.
- **Life areas wheel:** the member rates 8 areas (health, work, money, family, learning, friends, rest, purpose) 1-5 monthly; the trend is the statistic. No data beyond the member's own rating.
- **Commitments:** "I promised X to Y by date" as a goal kind; overdue ones surface in Today. Uses existing goals table, no new schema.
- **Decision journal:** record a decision, why, and a review date; revisit and mark the outcome. Reuses `member_profile_items` with a new section label (schema check needed).
- **Trusted-person handover (legacy file):** the member names what should be handed over and to whom. HIGH risk, counsel first; do not build yet.
- **Household mode:** two members share selected sections by explicit invitation. HIGH risk (sharing RLS), counsel first.
- **Learning tied to goals:** a goal can point at a course/lesson page; progress shows on the goal.
- **Quiet mode:** one switch that hides every optional panel and leaves only Today (answers the "too complex" complaint directly).

## Cuts (complexity the platform should lose)
- Merge near-duplicate finance pages behind one hub tab per task; fold tall catalogue pages (`movies`, `world`) as previously noted.
- Anything fed by `Math.random()` or hand-typed figures (bug class 9) should be removed, not restyled.
