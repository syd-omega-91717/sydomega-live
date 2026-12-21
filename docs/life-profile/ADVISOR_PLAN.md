# Status: SUPERSEDED (2026-12-18) by the correction below; the original design is kept for the record

# AI advisor over the life file: design only (2026-12-18)

Risk class: HIGH (sends member personal data to a third-party model). No code, Edge Function or migration exists for this yet; this
file is the decision record that must be approved before any is written.

## Goal
Let a member ask a question ("what should I focus on this month?") and get an answer grounded in the parts of their own life file
they chose to share, with statistics computed from their rows, not invented.

## Rules (non-negotiable, each maps to an existing bug class)
1. **Off by default, fail closed.** Flag `life_advisor_enabled` (false). The Edge Function re-checks the flag server-side; a client
   that skips the UI gets a refusal, not data.
2. **Opt-in per section, recorded.** Each section has its own consent key in `omega_personal_context_consent_events`
   (decision + policy_version). The function reads the member's latest decision per key server-side; the client's claim is ignored.
3. **On-screen "what is sent" note before the toggle**, generated from `OmegaLife.sections[].reveals`, not hand-written text, so the
   note cannot drift from the registry.
4. **People are never sent.** `member_people` is `never_ai` in the registry and the function has no code path for it.
5. **Money is never sent in v1.** Added later, only after counsel, from `wealth_snapshots`.
6. **Numbers come from code, words from the model.** Counts, streaks, averages and dates are computed by the existing pure rules
   (`OmegaMyLifeOverview.compute`) and passed in as facts; the model is told not to produce statistics of its own (class 9, fabricated data).
7. **Not advice.** No medical, legal, financial or mental-health advice; the model is instructed to say when something needs a
   professional, and the page carries the existing "not advice" notice. Mood data never triggers diagnosis language.
8. **Minimum data.** Send titles/status/dates and aggregates; free-text notes only for sections where the member ticks "include my
   notes". Nothing is stored by the function beyond a usage count; the Anthropic key stays in Supabase secrets.
9. **Rate limit and size cap** per member per day, enforced server-side.
10. **Erase means erase.** Whole-file erase (life core) also withdraws all advisor consents.

## Build order (each step a separate PR, each dormant)
1. Consent table usage + consent UI + the generated note (client only, flag-gated, writes consent events).
2. Edge Function `life-advisor` (new entry in `supabase/config.toml`; merging deploys it, so it ships fail-closed behind the flag).
3. Advisor panel in My Life.

## Open for the owner / counsel
- Whether Anthropic as processor needs a DPA mention in the privacy notice.
- Whether "struggle"/concern free text may ever be sent, or only counts of items.
- Daily request cap and retention of the question text (default: not retained).
- Counsel items in `docs/COUNSEL_BRIEF.md` remain unanswered; nothing here flips a flag.

---

## Correction (2026-12-18): the advisor and its consent system already exist

Found while starting the consent step. Everything below was verified in the repo and, for counts only, in production.

- **The advisor is `supabase/functions/concierge`.** It reads `omega_personal_context_preferences` and
  `omega_personal_context_items` server-side (`concierge/index.ts:122-216`) and sends only items with
  `ai_processing_allowed = true`, gated by account-level `ai_personalization_enabled` and, for `highly_sensitive` items,
  `sensitive_data_processing_enabled`. A new `life-advisor` Edge Function would duplicate it.
- **The consent system exists and is hardened.** Account-level switches plus item-level `ai_processing_allowed` (with
  `ai_consent_at`), three sensitivity tiers, a consent audit log, durable revocation, and an export/erase UI
  (`omega-personal-context.js`, embedded in `life.html`, `intelligence.html`, `personal-intelligence.html`).
  Clients cannot insert consent events directly (`20261022130000`: "Preference changes remain the sole client-facing
  path"), so the per-section consent keys in the original design above could not have been written. That design is withdrawn.
- **Production state:** 0 context items, 0 preference rows, 0 consent events, 9 members. Nothing is committed either way.
- **Nothing in My Life reaches the concierge.** It reads only `omega_personal_context_items`. The four `member_*` life tables
  are never read by any AI path, so the statement on the My Life page ("nothing in My Life is sent to any AI") is true.

### What this means (owner decision needed; no code written)
The life file (`member_goals`, `member_profile_items`, `member_daily_entries`, `member_people`) was built without grounding
against the personal context graph, which has item kinds for goals, work, relationships and family. Options:
- **A (recommended): keep both, one AI-facing layer.** Life tables stay structured for statistics and the dashboard Today panel
  (numbers come from code). The context graph stays the only thing an AI can read. A later, member-initiated "Share with the
  advisor" on a single entry would create a context item (a dated snapshot, not a live link, so it can go stale; the member can
  re-share). `member_people` is never shareable. No migration, no Edge Function.
- **B: retire the four life tables into context items.** One store, but `metadata jsonb` is weak for the mood/cadence statistics
  and it is a rework of four dormant features.
- **C: leave them separate, never AI.** Simplest; the advisor never sees the life file.
Until the owner picks, nothing is built. All flags stay false.

### Decision (2026-12-21): the owner chose **A**
Keep both. The context graph (`omega_personal_context_*`) is the only layer an AI can read; the four `member_*` life tables stay
structured for statistics and the Today panel, computed by code. No migration, Edge Function or flag change was made with this
decision, and none is needed to record it. Follow-ups that A implies, each its own reviewed change and dormant until a human flips it:
(1) member-initiated "Share with the advisor" on a single entry, creating a dated context item, never live-linked;
(2) `member_people` stays unshareable; (3) money stays out until counsel answers `docs/COUNSEL_BRIEF.md`.

### Decision (2026-12-18): option A chosen and built
Owner: "Go with A". Built as client code only: no migration, no flag, no Edge Function. `omega-life-core.js` `share(key, row)` copies ONE goal or
ONE My Life entry into `omega_personal_context_items` as a dated snapshot. Rules: the copy starts with `ai_processing_allowed = false` (consent
stays in the Personal Context control, where the database trigger `omega_personal_context_guard_item` requires the account opt-in, plus the
separate sensitive-data opt-in for `highly_sensitive`); re-copying updates the same item and switches AI permission off again because the content
changed; concerns and needs are copied as `highly_sensitive`; check-ins and people are never copyable (owner decision, 2026-12-18); the button shows only while the section's
own flag is on; whole-file erase also removes copies (items whose metadata has `origin: my-life`). Deleting an original does not delete its copy
(stated in the on-screen message).

