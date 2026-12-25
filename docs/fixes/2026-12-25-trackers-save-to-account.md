# Mood, sleep and water trackers save to the account

**Date:** 2026-12-25.

The three trackers (and the cups on `nutrition.html`) wrote to this browser only; `life_entries` had 0 rows. New
`omega-life-sync.js` sends each new entry and each deletion there as well, using the same `client_ref` as the Import
button, and each page states where the entry ended up. Older browser entries are not sent automatically: a shared
browser can hold another person's history. The tracker pages still draw their own history from this browser, so an
entry logged on another device shows on the Life hub, not in the tracker. An entry removed with the Life hub's UNDO
stays in the tracker's list and is offered for import again. Sleep dreams and notes are not sent. No schema change.

Also: `omega-life-stats.js` now shows 90-day patterns when the last 30 days are empty (review finding on PR 1830).

Checked in headless Chromium with a stubbed client: log and delete on each page, a refused write, and a save inside a
Life hub tab. Not checked against production.
