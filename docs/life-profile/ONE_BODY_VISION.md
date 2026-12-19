# One body: product direction (proposal, 2026-12-18)

Status: proposal. Nothing here ships a flag, a policy or a migration. Confidence tags: [certain] measured in this repo, [likely] strong inference, [guess] judgment.

## The uncomfortable answers first
1. **"Collect every detail of every life" is the largest legal and trust risk the platform has.** [likely] Children's data, third-party names, health-adjacent entries and free-text concerns are special-category or high-risk data in most jurisdictions. Counsel review (open item 2) gates it. Until then the design rule is collect less, say why, and let the member erase everything.
2. **243 pages is a collection of features, not a body.** [certain] The dashboard in Calm view was 2,838px tall and showed the same footer twice and two identical hub orbs; with Calm off it is 8,311px. Members do not read a page that long.
3. **Statistics and advice need data the platform does not have yet.** [certain] The life-profile tables hold 0 real rows and every flag is false. An advisor over empty tables would invent answers (bug class 9). The order is: members log, then trends, then advice.
4. **A more complete profile is not a better product by itself.** [guess] Retention follows from one useful daily moment, not from depth of profile. Build the daily moment first.

## One body = four spines every page plugs into
| spine | state | next step |
|---|---|---|
| Life core (one registry: export, erase, AI scope, consent) | built, dormant (`omega-life-core.js`) | real-account check, then flip one section at a time |
| Today (one daily surface) | partly built (dashboard TODAY, `omega-life-today.js`) | make it the default landing; Calm trims it (this change) |
| Ask (one box over the member's own file and the platform) | built (2026-12-19): a provider in the Ctrl+K box, `omega-ask.js`; search only, no AI, per-section flags | surface it (a visible trigger on Today); the advisor gate still applies before any AI |
| Alerts | rules exist (overdue contact, stale goal) | in-app first; email via the existing weekly-digest function later |
Timeline (one stream of the member's own events) follows once Today is stable.

## Ideas not yet in IDEAS.md
- **Life areas wheel** (8 areas, 1-5 monthly): the trend is the statistic, no extra data collected. [likely] cheapest honest statistic.
- **Decision journal and commitments:** reuse existing tables, surface due ones in Today.
- **"Why am I asked this?"** line on every field: purpose, retention, who can read it. Turns the privacy burden into a trust feature.
- **Data diet:** the member picks Minimal / Balanced / Full; the profile only asks for what that level needs. Directly resolves the simplicity-versus-depth tension.
- **Explain-the-number:** any statistic or alert opens the exact rows it came from.
- **Season view:** Today changes by life season (exam, new job, new baby) chosen by the member. [guess]
- **Handover file and household mode:** HIGH risk, counsel first, not before items 1-3 below.

## Decisions on the four open items
1. Real-account check: human step. I never flip the four life-profile flags. Do it with one test member and one section.
2. Counsel review: human step. Brief is `docs/COUNSEL_BRIEF.md`. Blocks free-text concerns, people, children, retention, money.
3. Four erasure-policy entries still `reviewed:false`: stay unreviewed until a person reads each.
4. Calm and Today: **build now** (my call). Waiting for the owner to try the switch delays the priority the owner just restated. Calm is reversible per viewer.
