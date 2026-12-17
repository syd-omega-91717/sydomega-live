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
