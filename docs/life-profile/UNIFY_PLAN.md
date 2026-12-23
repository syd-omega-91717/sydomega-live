# One place to write, one switch for the advisor

**Status: steps 1 to 3 approved by the owner and built (2026-12-23); step 3 is dormant behind
`life_advisor_switch_enabled`; step 4 AWAITING-HUMAN-REVIEW.**

Step 3 differs from the table below in one way: switching off deletes only a copy the platform wrote. A copy the member
edited in Personal Context is kept, with AI off. `privacy.html` now names Anthropic and OpenAI (the router supports both).

Turn it on with:
`insert into public.platform_settings (key, bool_value) values ('life_advisor_switch_enabled', true) on conflict (key) do update set bool_value = true;`

**Before turning the flag on:** `omega_ai_requests` shows 12 requests, all blocked with `ai_provider_not_configured`
(last 2026-12-06). Set the provider key and confirm one real answer first.
No schema, data or flag is changed. "Problems found" 1 and 2 describe the state before steps 1 and 2.
Risk class: HIGH (consent over personal data). Date: 2026-12-23.

## Recommendation

**Do not merge the two stores. Make them behave as one for the member.**

This reverses the advice given before this plan ("unify the two private stores"). That advice missed that the split is a
recorded decision: option A in `ADVISOR_PLAN.md`, chosen 2026-12-18 and confirmed 2026-12-21. Life tables are never read
by an AI; `omega_personal_context_items` is the only life record an AI can read, under account and item consent. Merging
would remove that boundary to fix a problem of screens, not of storage. Confidence: high.

## What is there now (measured on the live project, counts only)

| store | written by | read by AI | rows |
|---|---|---|---|
| `member_goals`, `member_profile_items`, `member_daily_entries` | Sky, My Life, Dreams | no | 0 / 0 / 0 |
| `member_people` (flag off) | My Life | never | 0 |
| `omega_personal_context_items`, `_links` | Life page, "Copy to Personal Context" | yes, with consent | 0 / 0 |
| `omega_personal_context_preferences`, `_consent_events` | Life page switches | gate | 0 / 0 |
| `ai_memory` | `omega-memory.js` | yes, with account consent | 16 (2 accounts, last written 2026-10-23) |

9 accounts exist. The goals, items and daily flags are **on**; people is off.

**The bigger problem is not the split: nobody has entered anything.** Changing this is cheap now because there is nothing to
migrate. It will not by itself make anyone write.

## Problems found

1. **The "whole life file" export is incomplete.** `omega-life-core.js` `exportAll()` reads only the four `member_*`
   tables. Personal Context notes, links and consent history are not in it (the Life page exports those separately).
2. **Deleting an entry leaves its AI-readable copy.** Deleting in the Sky, My Life or Dreams removes the original only.
   Only "erase everything" removes copies. If the member had allowed AI for that copy, the deleted text stays usable.
3. **Editing leaves a stale copy.** The copy is a dated snapshot; nothing updates it unless the member copies again.
4. **The Sky has no way to allow the advisor.** The member must copy on another page, then find the copy on the Life page
   and tick it there.
5. **The advisor would use very little.** `concierge` takes the 8 most recently updated permitted items, keeps those that
   share a word with the question, and sends at most 3. "What should I focus on?" can match nothing.
6. **Old AI memory predates consent.** The 16 `ai_memory` rows are sent only with account consent, which nobody has given.
   A member who switches it on later would have these older rows recalled too.

## Target

- The member writes in one place (the Sky). Every star has one switch: **"Let the advisor use this"**, off by default.
- On: the platform creates or refreshes the copy and permits AI for it. Off: it withdraws the permission and removes the copy.
- Editing updates the copy. Deleting the star deletes the copy.
- Concerns and needs keep the second, separate "highly sensitive" permission.
- Check-ins and people get no switch. That rule does not change.

The database already enforces the consent rules (`omega_personal_context_guard_item`), so the switch cannot grant what the
account has not. The first time, it must show what account-level AI personalisation means and ask, not turn it on silently.
"Off removes the copy" assumes the copy was made by the platform; hand-written Personal Context notes are never touched.

## Steps (one pull request each, in this order)

| # | change | schema | risk |
|---|---|---|---|
| 1 | Export includes Personal Context notes, links and consent history | none | low |
| 2 | Deleting an entry also deletes its copy, on all three pages; if that fails, say so and keep the entry | none | medium |
| 3 | The switch on each star, with the first-time account consent screen; edits refresh the copy | none | high |
| 4 | Advisor retrieval: send permitted goals and concerns even without a word match, within a stated size cap, and show the member what was sent | Edge Function | high |

Steps 1 and 2 are fixes worth making even if 3 and 4 are never approved. Step 4 is a live Edge Function deploy on merge.

**Not in this plan:** merging tables, moving rows, switching on people or family, turning on any flag, web research, alerts.

## Reversal

Steps 1 to 3 are client code: revert the pull request. Copies already made stay as ordinary Personal Context notes the
member can delete. Permissions granted stay granted until the member withdraws them, so step 3 is not fully undone by a
revert. Step 4 reverts by redeploying the previous function; data already sent to the model provider cannot be recalled.

## Verification

Stubbed browser tests for each step, including every write failing. For 2 and 3, a two-account impersonation check on the
real database (another member and the owner cannot read, change or delete the copy) before any real use.

## Decisions for the owner

1. Approve steps 1 and 2? (Recommended: yes.)
2. Approve step 3? (Recommended: yes, after 1 and 2.)
3. Step 4: may free text of concerns be sent to the model, or titles only? (Recommended: titles only first.)
4. The 16 old `ai_memory` rows: delete, or keep? (Recommended: delete; they are not needed and predate consent. This
   cannot be undone, and is not done by any step above.)
5. `privacy.html` and `terms.html` do not mention Anthropic, the model provider. Add it before step 3 reaches members
   other than you.
