### Add the Zodiac Wars concept trailer to the Vision concept tab (2026-12-10)

**What.** `assets/large/intro/zodiac-wars-concept-trailer.mp4` (66 s, 1280x720 H.264/AAC, 7.5 MB, Git LFS) is added as a clip in the CONCEPT ART tab of `vision.html`: `preload="none"`, poster `assets/agents/ensemble-1280.webp` (an existing file, so no new image), never autoplays. A rights record is added to `docs/media-rights.json` (`owner-generated`).

**Why it is labelled the way it is.** The script is drawn from `docs/canon/zodiac-wars/BIBLE.md` and `omega-agents.json`, which are proposed draft canon, not approved (CLAUDE.md 8.1 class 9: never present invented material as established). The film opens and closes with "CONCEPT TRAILER · DRAFT CANON · PROPOSED, NOT APPROVED · NOT A RELEASED FILM", and the caption and the tab note say it is a slideshow render with synthetic voices and a synthesised score, not a video model's output.

**Audio provenance.** Ten voice lines are Cartesia sonic-3.6 text-to-speech via the owner's Speko account (about US$0.07). Score and effects are generated in numpy; no sample or third-party music. Real licensed music was not possible: vidIQ music costs 25-40 credits and the account had 6.

**Verified.** Source cut: `ffprobe` duration 66.0 s, `ebur128` about -21 LUFS, contact sheet of frames at 2, 8, 28, 33, 41, 59 and 63 s checked by eye. Repository gates are listed in the PR description.

**Not verified.** The audio was not listened to by a person; levels and ducking are measured only. Browser playback and production serving are untested: `main` cannot deploy while `production-migration-gate` blocks on migration `20261208204900`. Speko's and Cartesia's terms (commercial use, synthetic-voice disclosure) were not reviewed; the owner must confirm them.
