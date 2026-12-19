# Life profile phase 5: people (first name and relationship only), dormant

**Request (owner):** "Yes, apply the migration and go ahead with people", after the owner approved the stored defaults on
2026-12-17 ("other people: first name plus a relationship label only").

**Added:** table `member_people` (first name, a relationship label from a fixed list, and the MEMBER's own stay-in-touch plan:
last contact date and a cadence in days), flag `life_profile_people_enabled` = false, four own-row policies (INSERT/UPDATE need
the flag; SELECT/DELETE never do), column grants excluding `user_id`/`id`/`created_at`. UI: a "People in my life" section inside
`mylife.html` (`omega-mylife-people.js`, CSP-clean, no new page), only the add form behind the flag gate, own export and erase
always reachable. The overview gains two lines: people past the stay-in-touch time the member set, and people with no contact
logged yet. A person with no cadence is never called overdue. If the people read fails the rest of the overview still renders.

**What is deliberately NOT stored about another person:** no surname, phone, email, address, date of birth, notes, photo or any
free text. The table has exactly these columns: `id, user_id, first_name, relationship, last_contact_on, keep_in_touch_days,
created_at, updated_at` (read back from `information_schema` in the local test). Free text about a third party is the thing that
turns a list of names into a dossier; the cadence and last-contact fields describe the member's own plan, not the other person.

**Carried over from the Codex P1 on the daily check-in:** updates match the loaded `updated_at`, so a stale second tab is refused
with the member's change not applied, never a silent overwrite.

**Checked (local Postgres 16 stub, real RLS via `SET LOCAL ROLE authenticated`):** flag off blocks writes; own insert ok; spoofed or
reassigned `user_id` refused; another member sees and changes 0 rows; bad relationship, blank or 61-char name, cadence 0 or 400
rejected by CHECK; anon denied; flag off keeps select and erasure. Headless Chromium on a fake client: flag off shows the notice
with export and erase visible; flag on add, "Talked today", stale-tab refusal, delete, export, erase all work; an HTML payload in
the name renders as text; a forced write failure shows an error and stores nothing; 0 page errors. `compute()` run in Node.

**Not applied to production.** The migration is registered `PENDING_REVIEW`/`NOT_APPLIED`; the owner approved building people, not
yet this live apply, so `production-migration-gate` reports BLOCKED until they do and the ledger is recorded.

**Honest limits:** a first name is still personal data about someone who has not agreed to be listed; a child's first name is more
sensitive, and the page tells members to use a first name or initial. Counsel should say whether a first name plus a label held
privately by the member needs a notice to the people listed (the "household exemption" question differs by jurisdiction; nothing
here claims an answer). The 9 relationship labels are a fixed list I chose. Not tested live: the flag-on path with real rows.
