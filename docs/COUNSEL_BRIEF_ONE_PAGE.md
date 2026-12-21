# Counsel brief, one page: the personal-data layer

**For:** the owner's lawyer(s). **Not legal advice.** It lists facts and questions; every law named is a pointer for counsel to confirm. Jurisdictions: Lebanon, UAE/GCC, United States, EU/UK. Full detail and the money/family questions: `docs/COUNSEL_BRIEF.md`. **Nothing below ships until counsel answers in writing.**

## What exists (verified in the repo, 2026-12-21)
- Invite-and-approval membership site, one owner, 9 accounts. **No money moves.** Every feature flag below is `false`; 0 context items and 0 life-profile rows exist.
- A private "life file" a member fills in for themself: goals, notes, mood/energy self-ratings (1 to 5), and later people (first name + relationship label only) and money (own figures only). One-click export and erase across all sections.
- An optional AI advisor (`supabase/functions/concierge`). It calls Anthropic's API from the server. It reads only items the member explicitly shared, with account-level and item-level consent, an audit log, and revocation. People and check-ins are never sent. The question text is not retained by default.
- Cloudflare Web Analytics was switched on for the site on 2026-12-21 (cookieless page-view counts; it takes effect on the next deployment). The cookie banner says the platform does "not track you without consent".
- The owner account can read member data schema-wide today (`is_platform_owner()`), except the life-profile tables, which are own-row only.

## The six questions that block the next step
1. **Lawful basis and notice.** For a member's own goals, notes and mood ratings, what basis and privacy-notice wording is needed in each jurisdiction? Does self-rated mood count as health or special-category data anywhere?
2. **Third parties.** A member may record a relative or friend by first name plus a label. Does that need notice to the person listed? Do children's first names need a stricter rule? What retention limit applies?
3. **AI processing.** Is Anthropic a processor needing a DPA and a named line in the notice? Are cross-border-transfer rules triggered (Lebanon Law 81/2018, UAE PDPL, EU/UK GDPR chapter V, US state laws)? Is per-item opt-in consent enough, and is the "not advice" notice enough for statistics and alerts that touch mood, money or health?
4. **Owner access.** The owner can see member data elsewhere. What must the notice say, and should the life-profile tables stay owner-blind (as built) as a condition of launching?
5. **Age and erasure.** Is owner attestation enough age assurance for an adults-only service? Are one-click export and erase, plus withdrawal of advisor consents on erase, enough for access and deletion rights?
6. **Analytics and the banner.** Cloudflare Web Analytics counts every visitor, including before they answer the cookie banner. Is cookieless, aggregate counting outside the consent requirement in each jurisdiction (ePrivacy/GDPR for EU/UK, UAE, Lebanon, US state laws)? Must the privacy notice name Cloudflare, and should the banner's "we do not track you without consent" sentence be reworded or the beacon gated on consent?

## What we ask counsel to return
For each jurisdiction: (a) conditions to switch each flag on (`life_profile_enabled`, `life_profile_people_enabled`, the advisor, any money section) and whether the analytics beacon may stay on as is; (b) required notice and consent wording; (c) anything that must stay off. Answers go to `GAP_ANALYSIS.md` §S; only then does any flag change, and only the owner flips it.
