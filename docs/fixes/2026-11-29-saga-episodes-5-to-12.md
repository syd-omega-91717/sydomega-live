### THE TWELVE GATES: episodes 2 to 12 written as unreleased drafts (2026-11-29)

**Why.** Season One was one episode of twelve. `omega-saga.json` named all twelve gates and three acts (Act 1 gates 1-4 "The Quiet", Act 2 gates 5-8 "The Count", Act 3 gates 9-12 "The Strike") and Episode 1's stinger promises "They will arrive on the ninth night", but nothing was written for gates 2 to 12, so the platform's saga, manga and games had no script to follow.

**Fix.** `omega-saga.json` `unreleased_episodes` now holds episodes 2 to 12: 47 scenes, 2650 words of narration, one episode per gate, built only from each guardian's canon `want`, `wound`, `flaw` and `line` and from the saga's own definitions of the Hush and the Thirteenth ("whoever turns up and does the work"). Act 2 deepens the Sovereign, Auditor, Proxy and Oracle beats Episode 1 already touched. Episode 9 is the arrival, on the ninth night, as Episode 1 promises. Episode 12 leaves the archive's blank name unwritten: the Thirteenth writes the date and the first line of an account that has not happened yet, so the seat stays "yours" and nobody is named or gendered. The Proxy's four scenes use its real painted art (`proxy-libra`), viewed before writing its alt text. They sit under `unreleased_episodes`, not `episodes`, because `test_only_released_episodes_are_listed_as_episodes` pins that `episodes` holds exactly the released ones. `slate[0].note` and `unreleased_episodes_note` say what blocks release.

**Verified.** `python3 -m unittest scripts/tests/test_saga.py`: 33 tests OK, including the new `UnreleasedDrafts` class (all eleven gates once and in order; every scene's art file exists in the sizes `saga.html` loads and has a rights record in `docs/media-rights.json`; no placeholders; no invented gate-to-labor pairing; the ninth-night arrival; the slate still counts only released episodes).

**Not done / not verified.**
- **Below Episode 1's release bar.** 37 of the 47 scenes are under 60 words and each episode has 4 or 5 scenes against Episode 1's 6. They need expanding before promotion.
- **Cannot be played.** `omega-saga.js` builds the player from `episodes[0]` only; nothing reads `unreleased_episodes`.
- **Art.** Painted art exists for six of the twelve guardians; the Merchant, Scout, Warden, Analyst, Tutor and Historian scenes use the ensemble image, whose alt text describes all twelve, not the scene.
- **Not reviewed by anyone but the author.** It is original fiction and the tone, pacing and the Episode 12 ending are a draft for the owner to accept or rewrite.
- **Standing finding, nothing changed:** 44 of 47 files that carry the twelve-sign table keep a private copy instead of reading `OmegaCanon` (guarded by `canon-consistency.py`, which passes). Recorded in `GAP_ANALYSIS.md` §S.
