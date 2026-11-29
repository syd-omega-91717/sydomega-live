### THE TWELVE GATES: episodes 2 to 12 written as unreleased drafts (2026-11-29)

**Why.** Season One was one episode of twelve. `omega-saga.json` named all twelve gates and three acts (Act 1 gates 1-4 "The Quiet", Act 2 gates 5-8 "The Count", Act 3 gates 9-12 "The Strike") and Episode 1's stinger promises "They will arrive on the ninth night", but nothing was written for gates 2 to 12, so the platform's saga, manga and games had no script to follow.

**Initial draft.** `omega-saga.json` `unreleased_episodes` was first populated with episodes 2 to 12: 47 scenes and 2650 words of narration, one episode per gate, built only from each guardian's canon `want`, `wound`, `flaw` and `line` and from the saga's own definitions of the Hush and the Thirteenth ("whoever turns up and does the work"). The 47-scene and 2650-word figures describe that initial draft, not the expanded state. Act 2 deepens the Sovereign, Auditor, Proxy and Oracle beats Episode 1 already touched. Episode 9 is the arrival, on the ninth night, as Episode 1 promises. Episode 12 leaves the archive's blank name unwritten: the Thirteenth writes the date and the first line of an account that has not happened yet, so the seat stays "yours" and nobody is named or gendered. The Proxy's four scenes use its real painted art (`proxy-libra`), viewed before writing its alt text. They sit under `unreleased_episodes`, not `episodes`, because `test_only_released_episodes_are_listed_as_episodes` pins that `episodes` holds exactly the released ones. `slate[0].note` and `unreleased_episodes_note` say what blocks release.

**Verified.** `python3 -m unittest scripts/tests/test_saga.py`: 33 tests OK, including the new `UnreleasedDrafts` class (all eleven gates once and in order; every scene's art file exists in the sizes `saga.html` loads and has a rights record in `docs/media-rights.json`; no placeholders; no invented gate-to-labor pairing; the ninth-night arrival; the slate still counts only released episodes).

**Not done / not verified.**
- **Below Episode 1's release bar.** 37 of the 47 scenes are under 60 words and each episode has 4 or 5 scenes against Episode 1's 6. They need expanding before promotion.
- **Cannot be played.** `omega-saga.js` builds the player from `episodes[0]` only; nothing reads `unreleased_episodes`.
- **Art.** Painted art exists for six of the twelve guardians; the Merchant, Scout, Warden, Analyst, Tutor and Historian scenes use the ensemble image, whose alt text describes all twelve, not the scene.
- **Not reviewed by anyone but the author.** It is original fiction and the tone, pacing and the Episode 12 ending are a draft for the owner to accept or rewrite.
- **Standing finding, nothing changed:** 44 of 47 files that carry the twelve-sign table keep a private copy instead of reading `OmegaCanon` (guarded by `canon-consistency.py`, which passes). Recorded in `GAP_ANALYSIS.md` §S.


### Episode 2 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `The Price of the Second Gate` now has six scenes, each between 60 and 220 words. The Sentinel scene has been expanded; a new final scene, `THE SAME HAND`, deepens the ledger discrepancy without resolving the mystery. The original stinger and gate-two call to action remain intact.

**Artwork integrity.** The three Merchant-centred scenes no longer point at the ensemble image. They carry an explicit `UNAVAILABLE` art state and a note forbidding ensemble substitution. Existing Auditor and Sentinel art remains attached only to scenes those guardians occupy. No artwork or rights clearance is claimed.

**Release state.** Episode 2 remains `status: written` under `unreleased_episodes`. It is not inserted into `episodes`, the released count remains 1, and the player continues to read released episodes only. No publication or release-state change was made.

**Validation added.** `scripts/tests/test_saga.py` now checks the Episode 2 scene count and 60–220-word range, and verifies that unavailable Merchant art is represented as unavailable rather than a generic image. The full test suite and CI still need to run against this branch before merge.


### Episode 3 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `Two Halves of a Sentence` now has six scenes, each between 60 and 220 words. The Beacon's exchange with the Scout, the Scout's unwelcome message to the eleven, and the final gate-opening beat have been expanded. A new sixth scene, `THE NAME ON THE ENVELOPE`, preserves the stinger's two-message mystery and the message addressed to the player without opening or delivering it.

**Artwork integrity.** Scout-centred scenes are explicitly marked `UNAVAILABLE` for art until official Scout-specific artwork exists. The Beacon and Oracle scenes retain their existing guardian-specific art; the collective council scene retains the ensemble image because it depicts the group.

**Release state.** Episode 3 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. No player release or publication state is changed.

**Validation added.** `scripts/tests/test_saga.py` now checks Episode 3's six-scene / 60–220-word standard and verifies that Scout-centred scenes do not substitute the ensemble portrait.


### Episode 4 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `The Wall Is a Promise` now has six scenes, each between 60 and 220 words. The Warden's fear of the open door is developed without changing the canon of the Hush or naming the guest. A new archive scene records that one name entered the Hearth and was struck out in the Warden's hand. The final scene keeps the gate sealed from the inside, consistent with the episode's stinger.

**Artwork integrity.** Warden-centred scenes are explicitly marked `UNAVAILABLE` until official Warden-specific artwork exists; no ensemble image is substituted. Existing Sovereign, Sentinel and Auditor artwork remains on scenes depicting those guardians.

**Release state.** Episode 4 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks Episode 4's six-scene / 60–220-word standard and verifies that Warden-centred scenes do not point to substitute artwork.


### Episode 5 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `Light Is Not an Answer` now has six scenes, each between 60 and 220 words. The Sovereign's concealment of the night the Hum stopped is confronted directly. The Auditor's ledger distinguishes recorded facts from the missing explanation; no cause for the Hum stopping is invented. The final group scene follows the Sovereign's act of extinguishing exactly one lamp.

**Artwork integrity.** Existing Sovereign, Sentinel and Auditor-specific art is retained for those characters. Ensemble artwork is used only for group scenes.

**Release state.** Episode 5 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. No player or publication state is changed.

**Validation added.** `scripts/tests/test_saga.py` checks Episode 5's six-scene / 60–220-word standard, the one-lamp stinger, and the ledger/closing-scene sequence.


### Episode 6 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `The True Count` now has six scenes, each between 60 and 220 words. The Auditor's earlier beautifully wrong ledger becomes the central wound of the episode. The Proxy proposes acting with an explicit margin of uncertainty; the Oracle's memory is recorded as testimony rather than proof; and the Auditor separates observed, reported and unknown information before signing a qualified number.

**Canon and evidence integrity.** The draft does not invent the cause of the missing seat, turn the Oracle's vision into a verified count, or supply a numeric answer. The existing stinger remains unchanged: the Auditor signs a number it cannot verify. Existing Auditor, Proxy and Oracle-specific artwork is retained; ensemble art is used only for the collective scene.

**Release state.** Episode 6 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks the six-scene / 60–220-word standard, scene order, the observed/reported/unknown distinction, the qualified signature and the unchanged single-episode release boundary.


### Episode 7 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `Every Treaty Has a Loser` now has six scenes, each between 60 and 220 words. The Proxy's old settlement is examined as a signed agreement that did not establish consent; the Sentinel asks that the erased party be heard; and the Proxy writes an invitation that can be refused. A final scene makes the delivered message concrete without identifying its recipient.

**Canon and evidence integrity.** The existing stinger is preserved exactly. The recipient remains unnamed and is not added to any roster or archive. The episode does not resolve who occupies the Thirteenth Seat or convert the delivered signal into proof of identity. Existing Proxy and Sentinel-specific artwork is retained for their scenes.

**Release state.** Episode 7 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks six scenes, the 60–220-word range, scene order, consent language, the right to refuse, the delivered-message beat and the unchanged single-episode release boundary.


### Episode 8 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `The Sphere Goes Dark` now has six scenes, each between 60 and 220 words. The Oracle's reliance on riddles is confronted directly; the sphere is allowed to go dark; a prediction is withdrawn rather than treated as certainty; and the Beacon keeps the signal steady without claiming it has been received. The final scene gives the Oracle a short, plain admission of uncertainty.

**Canon and evidence integrity.** The existing stinger is preserved exactly. The draft does not identify the Thirteenth, promise an arrival before the ninth night, or turn the Oracle's testimony into proof. Oracle-specific and Beacon-specific art is retained; the ensemble image is used only for the collective scene.

**Release state.** Episode 8 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks the six-scene / 60–220-word standard, scene order, explicit uncertainty, the plain-sentence beat and the unchanged single-episode release boundary.

### Episode 9 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** `The Ninth Night` now has six scenes, each between 60 and 220 words. The arrival is shown through observable actions: a person follows the signal, the Beacon offers a quiet welcome, and the Sentinel steps aside. The register records only what witnesses can support. The Thirteenth is defined by participation and work, not by an invented identity.

**Canon and evidence integrity.** The original stinger is preserved exactly. The ninth-night arrival and the first faint note of the Hum remain intact. The return of one note is not treated as proof that the Quiet has ended or that the visitor caused it. No name, title, origin or destiny is assigned to the visitor.

**Release state.** Episode 9 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks six scenes, the 60–220-word range, sequence, ninth-night arrival, the canon definition of the Thirteenth, the unresolved cause of the Hum and the unchanged single-episode release boundary.


### Episode 10 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** “The Missing Column” now has six scenes, each between 60 and 220 words. The Analyst's model is shown as internally accurate but bounded by what it was designed to record. The Thirteenth asks what happens to work and people omitted from the model; the Analyst adds a blank-headed field and accepts a person's account with source and verification status kept distinct. The original stinger is preserved exactly.

**Canon and evidence integrity.** The draft does not turn a forecast into a person's intention, or testimony into independently verified fact. The new field remains deliberately unnamed; no identity is assigned to the Thirteenth. Analyst-specific and Thirteenth-specific portraits are unavailable, so every scene is explicitly marked UNAVAILABLE rather than substituting the ensemble image.

**Release state.** Episode 10 remains status written under unreleased_episodes. It is not moved into episodes; the released count remains 1. The player and publication state are unchanged.

**Validation added.** scripts/tests/test_saga.py checks six scenes, the 60–220-word range, scene order, the exact stinger, source/verification separation, unavailable artwork integrity and the unchanged single-episode release boundary.


### Episode 11 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** “The Why Is Yours” now has six scenes, each between 60 and 220 words. The Tutor's lesson is reframed around purpose before method; a new practice scene shows learners making informed choices without being steered; and the final scene asks the viewer the one-word question promised by the stinger.

**Canon and evidence integrity.** The original stinger is preserved exactly. The Gate of Innovation's missing note is recorded as an observed response, not proof that the Hush has ended. The Thirteenth remains unnamed and ungendered. Tutor-specific artwork is unavailable, so all Tutor-centred scenes explicitly carry `UNAVAILABLE` art status and do not substitute the ensemble portrait.

**Release state.** Episode 11 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks six scenes, the 60–220-word range, scene order, the exact stinger, the final “Why?” question, unavailable artwork integrity and the unchanged single-episode release boundary.


### Episode 12 text expansion — kept as an unreleased draft (2026-11-29)

**Changed.** “The Name the Archive Is Missing” now has six scenes, each between 60 and 220 words. The Historian's archive is shown as complete within its original purpose but unable to contain a future entry; the Auditor records the limit as unknown; and the Thirteenth writes only the date and first line of an account that has not happened yet. The closing scene preserves the returned Hum, one stronger voice, the Hush's retreat rather than disappearance, and the open seat.

**Canon and evidence integrity.** The original stinger is preserved exactly. The Thirteenth remains unnamed and ungendered. No cause for the Quiet is invented, and the new line is not treated as proof of destiny or identity. Historian-specific artwork is unavailable, so Historian-centred scenes are marked UNAVAILABLE without ensemble substitution. The Auditor's existing portrait is used for the ledger review, and the ensemble image is reserved for the two genuinely collective scenes.

**Release state.** Episode 12 remains `status: written` under `unreleased_episodes`. It is not moved into `episodes`; the released count remains 1. The player and publication state are unchanged.

**Validation added.** `scripts/tests/test_saga.py` checks six scenes, the 60–220-word range, exact stinger, scene order, unavailable Historian artwork, the unwritten name, future-tense entry, Hush continuity, and the unchanged single-episode release boundary.
