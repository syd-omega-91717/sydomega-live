### Add the Omega intro film to the Vision concept tab (2026-12-10)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**What.** `assets/large/intro/omega-intro-film.mp4` (22.2 s, 1280x720, 3.67 MB, Git LFS) is added as a clip in the CONCEPT ART tab of `vision.html`, `preload="none"`, poster `assets/concept/omega-signet-twelve-coins-1920.jpg`, with a rights record in `docs/media-rights.json` (`owner-generated`; Canva's and vidIQ's terms not reviewed, owner to confirm). It is not muted by attribute, since it carries a quiet synthesised drone; it never autoplays.

**Why the tab's note changed.** The tab said its clips were generated with Google Veo. This one is not: it is an ffmpeg slideshow of the platform's own AI portraits with titles read from `omega-agents.json` (sign, element, god) and four sine oscillators for sound. The note now says so, and the caption says "no video model" (CLAUDE.md 8.1 class 9: never present media as something it is not).

**Verified.** `vercel-build.sh` copies a real MP4 to `public/assets/large/intro/` (3,671,866 B, `ffprobe` 22.22 s), `lfs-pointer-guard` PASS; `media-rights-gate` PASS (20 records); `asset-name-contract` PASS; `omega-registry --check` OK; `audit.py` 0 critical / 8 warnings; `verify-runtime.js --pages vision.html` PASS; 102 asset/media/LFS/registry tests OK.

**Not verified.** That production serves the file as `video/mp4`: `main` cannot deploy while `production-migration-gate` blocks on migration `20261208204900`. Playback was not tested in a browser here; the file was checked with `ffprobe` only.
