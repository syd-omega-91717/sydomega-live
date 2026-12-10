### Add the Omega signet concept art to the Vision concept tab (2026-12-10)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**What.** One AI-generated 1920x1080 image (`assets/concept/omega-signet-twelve-coins-1920.jpg`, 372 KB JPEG) is added as a fourth labelled board in the CONCEPT ART tab of `vision.html`, with a rights record in `docs/media-rights.json` (licence `owner-generated`; Canva's and the model provider's terms were not reviewed and the owner must confirm them).

**Why this placement.** The tab already carries labelled AI mood media and says it is not a feature list (CLAUDE.md 8.1 class 9). The figure caption states that the sign glyphs on the coins are the model's own drawing and do not follow `omega-canon.json` (the same glyph repeats on several coins), so the art cannot be read as canon (8.1 class 8).

**Verified.** `media-rights-gate.py` PASS (19 records); `asset-name-contract.py` PASS; `omega-registry.py --check` OK; `audit.py` 0 critical / 8 warnings (baseline); `check-inline-js.py` clean; 148 asset/media/registry unit tests OK; `verify-runtime.js --pages vision.html` PASS.

**Not done.** Two more images were generated (elements ring, ascension staircase) but only exist in Canva as 198 px previews here: Canva's design-generation quota was exceeded, so they could not be exported at full size. `scripts/tests/test_omega_media_native_truth.js` fails identically on unmodified `main` (missing the phrase `does not infer publication`); unrelated to this change.
