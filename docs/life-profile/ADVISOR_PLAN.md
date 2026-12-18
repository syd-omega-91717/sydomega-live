# Status: AWAITING-HUMAN-REVIEW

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
