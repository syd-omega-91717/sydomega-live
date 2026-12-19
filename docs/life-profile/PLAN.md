# Status: AWAITING-HUMAN-REVIEW

No Codex reviewer can be invoked from this session, so this record cannot claim APPROVED-BY-CODEX. The PR's Codex bot
reviews the code, not this plan; the owner is the reviewer of record. Nothing here is live: the flag ships `false`.

# Plan: "My life profile", Phase 1 (Goals and Dreams), dormant

Decided by the owner on 2026-12-17 ("Go with defaults"). Risk class: HIGH (new personal-data collection, new table, RLS).

## Goal
Let a member keep their own goals and dreams in one private place, as the first section of a larger "life profile".
Later sections (jobs, family, interests, concerns) and the advisor are **not** in this phase.

## What already exists (measured, live-schema snapshot)
`life_entries`, `habit_logs`, `health_logs`, `family_nodes` (0 rows), `ai_memory`, `interest_signals`,
`omega_member_life_surface`, `omega_personal_context_consent_events`, `consent_records`; pages `life`, `journal` (client-side
AES-GCM), `family`, `contacts`, `privacy`, `targets` (OKRs, localStorage + okr_* tables). No goals/dreams table exists.
`docs/COUNSEL_BRIEF.md` still blocks any family/money feature until counsel answers in writing.

## Key decisions (owner defaults)
1. **Other people:** never stored in this phase. Later: first name + relationship label only, after counsel answers.
2. **AI:** this phase sends nothing to any AI. Later sections are opt-in per section via the existing
   `omega_personal_context_consent_events`, with an on-screen note of exactly what is sent.
3. **First section:** goals and dreams (lowest legal risk, no third-party data).
4. **Dormant:** flag `public.platform_settings.life_profile_enabled` = false. The page is gated with `data-omega-flag`
   (fails closed) AND the INSERT/UPDATE policies require the flag, so nothing can be written while it is off even by a
   hand-crafted API call. DELETE and SELECT stay allowed always (right to erase / see what is held).
5. **No owner bypass:** unlike most member tables there is no `is_platform_owner()` read policy. Private life data is
   readable by its member only. This is a deliberate departure from the repo's usual owner-elevated pattern; the owner may
   reverse it, but should do so knowingly.
6. **No cross-user aggregates, no statistics:** with 9 accounts and 4 approved there is no population to compute from, and
   a number shown as fact without data is §8.1 class 9. The advisor phase must say "not enough data" where true.

## Threat surface (the repo's 8 classes)
| class | how handled |
|---|---|
| stored XSS | page builds DOM with `textContent` only; no innerHTML; titles/notes length-bounded by CHECK |
| silent-failure writes | every insert/update/delete checks `.error` before any success text or state change |
| RLS gaps | no `WITH CHECK(true)`; every policy `user_id = auth.uid()`; writes also need the flag |
| column mismatch | page and migration share one column list; `schema-dictionary.py` gate |
| module boundary | no inline `onclick`; handlers attached in the module |
| unguarded RPCs | no RPC added; table access only |
| races | single-row operations; no read-modify-write; `updated_at` set per update |
| missing edge cases | flag off, signed out, offline, empty list, error on each action: all show a plain message, never fake success |
Privilege/policy meeting (§8.1 class 6): `REVOKE ALL` from public/anon/authenticated first, then column-level grants
(INSERT/UPDATE exclude `user_id`, `id`, `created_at`), so `user_id` cannot be spoofed or reassigned.

## Out of scope
Contacts, family, jobs, health, finances, any AI processing, notifications/alerts, statistics, owner/admin read access.

## Success criteria
Flag off: page shows only the dormancy notice, table rejects writes. Flag on (owner's decision, not this PR): a member can
add, finish, drop, delete, export and erase their goals; another member and the owner cannot read them (tested by
impersonation, per CLAUDE.md §8.4). All repo gates green except the pre-existing 9b.

## Disagreement / open for the owner
- Reverse decision 5 (owner read access)? Default: no.
- Applying the migration: merging to `main` applies it to production (§8.2). The table is empty and write-blocked while the
  flag is false, but review the migration as live before merging.

---

# Phase 2 addendum (2026-12-18): "My Life" - work, interests, concerns, needs

Risk class: HIGH (new personal-data collection, new table, RLS). Status for this addendum: AWAITING-HUMAN-REVIEW, same reason as above.
Requested by the owner ("Continue and start with heavy work") after Phase 1 merged.

## What is in, and what is deliberately not
In: four self-only sections on one table `member_profile_items` (`section` in work, interest, concern, need), each entry a title,
an optional note, a status (active, resolved, dropped) and an optional "look at this again on" date. One page, `mylife.html`.
Out, and why:
- **Family, contacts, friends, any other person:** `docs/COUNSEL_BRIEF.md` blocks family until counsel answers in writing, and
  other people's details are third-party data the member cannot consent for. The page tells members to write about themselves only.
- **Money and finances:** blocked by the same brief.
- **Health fields:** no health columns. `health_logs` already exists for that. A free-text concern can still mention health;
  the page says not to, the data is never sent to an AI and never readable by anyone but the member, but this is a notice, not
  a control, and counsel should say whether it is enough.
- **Alerts, statistics, advisor, any AI:** not here. `review_on` is stored so a later alert phase has something real to read.

## Decisions carried over unchanged
Own flag, `life_profile_items_enabled` = false, separate from Phase 1's so each section can be switched on alone. INSERT and
UPDATE need the flag; SELECT and DELETE never do. The flag gate wraps only the add form, so export and erase stay reachable
(the lesson of Phase 1's Codex P1). No owner read policy. Column grants exclude `user_id`, `id`, `created_at`. No inline
script (CSP ratchet). Every write checks `.error` and an empty result.

## Verified before merge
Local stub Postgres 16: flag off blocks writes; flag on lets a member insert their own row; spoofed `user_id` refused; other
members see 0 rows; cross-member update/delete affect 0 rows; bad section and 141-char title rejected by CHECK; anon denied;
with the flag off, update blocked, select works, erasure works. Headless Chromium on a fake client: flag off shows only the
dormancy notice with export and erase visible; add, resolve, export, erase-all work; an XSS payload renders as text; forced
write failure shows an error and adds nothing. NOT verified: anything on the real project until the migration is applied.

## Phase 3 addendum (2026-12-18): read-only overview, no new data

Owner: "Continue with the next phase". Risk class: LOW (no schema, no new collection, no flag, read-only over rows the member
already owns). `Status: AWAITING-HUMAN-REVIEW` is inherited from the plan above; this addendum adds no new data class.
- **What:** `omega-mylife-overview.js` summarises the member's own `member_goals` and `member_profile_items` on `mylife.html`.
- **Decision 6 honoured:** no statistic is shown without rows behind it; fewer than 3 entries shows "not enough yet".
- **Not done, deliberately:** an AI advisor (needs per-section opt-in through `omega_personal_context_consent_events` and an
  on-screen "what is sent" note), alerts/notifications (needs a delivery channel decision), and family/contacts/money (counsel).
- **Open for the owner:** thresholds (30 days stale, 7 days soon, 3 entries minimum) are defaults; say if you want different ones.

## Phase 4 addendum (2026-12-18): daily check-in, dormant

Owner: "We should build all phases." Risk class: HIGH (new personal-data table, RLS). `Status: AWAITING-HUMAN-REVIEW` inherited.
- **What:** `member_daily_entries`, flag `life_profile_daily_enabled` = false; a section in `mylife.html`; overview lines.
- **Same controls as Phases 1-2:** own-row RLS, writes also need the flag, SELECT/DELETE always open, column grants exclude
  `user_id`, no owner read policy, no AI, DOM by `textContent`, every write checks `.error`.
- **New decision:** mood/energy are 1-5 self-ratings. No medical fields, no diagnosis language, no advice about mood. The
  overview shows a bare average only with 3+ rated days.
- **Open for the owner and counsel:** whether free-text "struggle" entries need a stronger notice before the flag flips.
- **Sequencing (owner asked for all phases):** people (first name + relationship label only), then money (the member's own
  figures only, no money movement), then the AI advisor last. People and money stay dormant and counsel-gated per
  `docs/COUNSEL_BRIEF.md`; nothing here changes any flag in that brief.

## Phase 5 addendum (2026-12-18): people, first name and relationship only, dormant

Owner: "go ahead with people", under the stored default "first name plus a relationship label only". Risk class: HIGH (third-party
personal data). `Status: AWAITING-HUMAN-REVIEW` inherited.
- **What:** `member_people`, flag `life_profile_people_enabled` = false; a section in `mylife.html`; two overview lines.
- **Data minimisation as the control:** no free text, surname, contact details or notes exist as columns, so they cannot be stored
  even by a hand-crafted API call. The only extra columns are the member's own last-contact date and a cadence.
- **Same controls as Phases 1-4:** own-row RLS, writes also need the flag, SELECT/DELETE always open, grants exclude `user_id`,
  no owner read policy, never sent to an AI, DOM by `textContent`, every write checks `.error`, updates are version-checked.
- **Open for counsel (per `docs/COUNSEL_BRIEF.md`; this changes none of the flags listed there):** whether a privately held first
  name plus a label needs a notice to the people listed; whether children's first names need a stricter rule; retention.
- **Open for the owner:** the 9 relationship labels; whether the cadence choices (7/14/30/60/90 days) suit.

## Phase 6 addendum (2026-12-18): life core, one registry for the whole life file

Owner: "make the project and repo and platform as one body, not separated features and pages". Risk class: LOW for code (no schema,
no migration, no flag), but it is the place the AI advisor will later read from, so the rule is recorded here first.
- **What:** `omega-life-core.js` declares every life-profile section once (table, write flag, columns, whether it may ever go to an
  AI). A "Your whole life file" panel in `mylife.html` gives one export and one erase across all sections. Each section's own
  export/erase stays; its erase button is now labelled for that section only (it said "Erase everything" while erasing one table).
- **Honest failure:** export refuses to produce a file if any section could not be read (no silently partial file); erase reports
  exactly which sections were and were not erased.
- **Adding a section** (people, goals, ...) is one entry in `SECTIONS`, not new export/erase code.
- **Money (owner said "do both"):** no new money table. Recorded decision: money joins the registry later as an opt-in section that
  reads the existing `wealth_snapshots`, only after counsel answers `docs/COUNSEL_BRIEF.md`. Reason: `expenses.html`/`wealth.html`
  already hold the member's figures; a second store adds liability, not capability.
- **Advisor:** design is `docs/life-profile/ADVISOR_PLAN.md` (no code, no Edge Function, no migration yet).

## Phase 7 addendum (2026-12-18): life today, a panel in the existing dashboard TODAY tab

Owner: "build the Today page". Risk class: LOW (read-only, no schema, no flag, no migration, nothing sent anywhere).
- **Decision: a panel, not a new page.** `dashboard.html` already has a TODAY tab and `config/page-cores.json` defines the
  dashboard as the "Today" core. A `today.html` would have been page 244 duplicating it. `omega-life-today.js` adds one panel at
  the top of that tab instead, so there is no nav, core, hub or world-manifest change.
- **What it shows (rules in the file, from the member's own rows):** today's check-in missing (only for members who use check-ins),
  goals at or within 7 days of their target date, entries whose look-again date has come, people past their own stay-in-touch plan.
  At most 3 of each kind.
- **Hidden until there is data.** With no rows (the current state, all four flags false) or if every read fails, the panel stays
  hidden and the dashboard is unchanged. It never says "nothing to do" on the strength of failed reads.
- **Open for the owner:** the 7-day window and the cap of 3 are defaults.

## Phase 8 addendum (2026-12-18): correction, the advisor and consent already exist

The Phase 4-7 addenda above say the AI advisor would need a new per-section opt-in through
`omega_personal_context_consent_events`. That is wrong: clients cannot write that table, and the advisor already exists as
`supabase/functions/concierge`, reading the personal context graph with account- and item-level consent. See the Correction in
`docs/life-profile/ADVISOR_PLAN.md` (which also lists options A/B/C and a recommendation). Lesson recorded: ground against the
existing personal context graph before adding any personal-data table (CLAUDE.md 9, "ground it against what is real here first").

## Phase 9 addendum (2026-12-18): option A built, copy to Personal Context

Owner chose A in `ADVISOR_PLAN.md`. See its Decision section. Client code only (`omega-life-core.js`, a button in `dreams.html` and `mylife.html`);
no schema, flag, migration or Edge Function. The AI-facing store stays the existing personal context graph; My Life tables are still never read by any AI.
Open for the owner: whether a stale snapshot is acceptable (the copy does not follow later edits to the original; re-copying refreshes it), and the
sensitivity mapping (concern, need = highly_sensitive; goal, work, interest = sensitive).

