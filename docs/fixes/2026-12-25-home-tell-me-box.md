### Home: a Tell me box (goal, worry, need; person dormant) (2026-12-25)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Why.** The owner asked for one box on Home to say anything, instead of many forms.
**Changed.** `omega-life-sky.js` (compact Sky only): type, then pick Goal, Worry or Need. Dream, work and interest sit
behind "More kinds". My Life is unchanged. Person writes a first name and relationship to `member_people` and shows only
when `life_profile_people_enabled` is true; it is **false** live (queried 2026-12-25) and was not changed. Strings added to
`i18n.js` and six packs (model-written, not reviewed by native speakers).
**Verified.** Headless Chromium with a recording stand-in, 1280 and 390, the people flag off and on: each type writes its
table and columns; Enter alone writes nothing; a failed save keeps the words; Person hidden with the flag off.
**Not verified.** A real member's save against production. `privacy.html` does not describe `member_people`; it should before
the flag is turned on.
