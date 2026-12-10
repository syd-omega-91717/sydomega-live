# Large media and Git LFS

**Status (2026-11-29): proven on a Cloudflare Pages preview.** Pages fetches Git LFS objects during its build and serves the real file. Nothing is tracked in
LFS yet, and no existing file was converted.

## What exists

| piece | where | what it does |
|---|---|---|
| LFS lane | `.gitattributes` (last block) | Sends only `assets/large/**/*.{mp4,webm,mp3,wav,jpg,png,webp}` through Git LFS. A README or `.gitkeep` beside the media stays plain text (`git check-attr filter -- <path>`). |
| Pointer guard | `scripts/lfs-pointer-guard.py`, run by `scripts/vercel-build.sh` after the copy step | Fails the build if any file in `public/` is an LFS pointer (a ~130-byte text file). The build copies media by extension, so without it a host that did not fetch LFS objects would copy the pointer under the real name, print `VERCEL_BUILD=PASS` and serve a 200 whose body is text. |
| CI policy | `OMEGA_LFS_POINTERS_OK=1` in validation-only workflows; `lfs: true` in deploying ones | See below. Pinned by `scripts/tests/test_lfs_pointer_guard.py`. |
| Image test | `scripts/tests/test_image_integrity.py` | Accepts a well-formed LFS pointer (its real bytes are checked wherever LFS is fetched); still rejects a malformed pointer, an oversized pointer-lookalike and any genuinely corrupt image. |

## The proof (2026-11-28)

A throwaway draft PR (#1627, closed unmerged) added a 117-byte `assets/large/lfs-selftest.json` tracked by LFS (oid `ada4712f01030efe049a8a74201ca4c1659c917265f7a93abe13474fc18e67be`).
The Cloudflare Pages preview for that commit served the real file, read straight from the preview URL:
`{"lfs_selftest":"REAL-FILE-REACHED-PAGES","if_you_read_a_git_lfs_pointer_instead":"Pages did not fetch LFS objects"}`.
Had Pages not fetched the object, the body would have begun `version https://git-lfs.github.com/spec/v1` and the guard would have failed that build.
On the same commits GitHub Actions, which checks out with `lfs: false`, failed the guard (and `test_image_integrity`) on the pointer: that is the gap the CI policy closes.

**Not proven:** a production deploy of `main` (the test was a branch preview; build settings are normally shared, but production was not exercised); files near
Cloudflare's 25 MiB per-asset limit (only 69, 196 and 117-byte files were tried); GitHub LFS bandwidth numbers under real use.

## CI policy: cheap CI, strict deploys

Every checkout that fetches LFS counts against GitHub's LFS **bandwidth quota** (check the current free-tier figures before relying on it), so CI does not fetch it everywhere.

- **Validation-only workflows** build the artifact and throw it away: `lighthouse-audit`, `omega-enterprise-gate`, `omega-release-readiness`, `repository-integrity`, and the Validate job in
  `vercel-production`, and its postponed-promotion live check (builds only to list HTML routes to compare with the live site). They set `OMEGA_LFS_POINTERS_OK: "1"`: pointers become a loud `WARN` and the guard exits 0.
  The promotion job's real deploy steps stay strict (`test_in_vercel_production_the_flag_is_only_on_the_two_validation_steps`).
- **Deploying workflows** build what they ship: `cloudflare-pages` (`wrangler pages deploy`) and `omega-static-failover` (GitHub Pages). They must not set the flag and they check out with `lfs: true`.
- **Deploy builds** (Cloudflare Pages itself, Vercel) are strict: the guard **ignores** the flag when `CF_PAGES`, `CF_PAGES_BRANCH`, `VERCEL` or `VERCEL_ENV` is set, even if someone sets it by mistake.
- A new workflow that runs the build fails `test_every_workflow_that_runs_the_build_is_classified` until it is added to one list on purpose.
- When Vercel promotion resumes, check how its deploy job builds: if it builds in Actions without `lfs: true` it will fail the strict guard the first time an LFS file exists (loud, by design).
  This is not hypothetical: the first LFS file (#1629) turned `Vercel Production` red on `main`, in the promotion job's live-check step (it runs the build without LFS, after confirming Cloudflare serves the commit). That step is now a validation-only use of the flag; any future step in that workflow that deploys the build must instead check out with `lfs: true`.

## First real file

`assets/large/agents/agents-showreel.mp4` (21 s, 1280x720, silent, 2,539,557 B, LFS oid `4c01abf0...`) was rendered with ffmpeg from seven images already in the repo and is shown on `characters.html` with `preload="none"`. Whether production serves it as a video (not a pointer) is only known after `main` deploys: check `/assets/large/agents/agents-showreel.mp4` returns `video/mp4` and about 2.5 MB.

## Second file

`assets/large/intro/omega-intro-film.mp4` (22.2 s, 1280x720, H.264 + AAC, 3,671,866 B, LFS oid `23d0f1bdc3...`) is shown in the CONCEPT ART tab of `vision.html` with `preload="none"` and a poster. Measured 2026-12-10: `scripts/vercel-build.sh` copies it to `public/assets/large/intro/` as a real MP4 (3,671,866 B, `ffprobe` duration 22.22 s) and `lfs-pointer-guard.py` passes. Whether production serves it as `video/mp4` is only known after `main` deploys, and `main` is not deploying while `production-migration-gate` blocks (migration `20261208204900`). `cloudflare-lfs-asset-smoke.py` still checks only the showreel.

A third file, `assets/large/intro/zodiac-wars-concept-trailer.mp4` (66 s, 1280x720, H.264 + AAC, about 7.5 MB), is shown in the same tab with `preload="none"` and the existing poster `assets/agents/ensemble-1280.webp`. Like the intro film it is only known to serve as `video/mp4` once `main` deploys; `cloudflare-lfs-asset-smoke.py` still checks only the showreel.

## Adding a large file

1. Once per machine: install the git-lfs client, then `git lfs install`.
2. Put the file under `assets/large/` with a tracked extension (others, such as `.mov`, are neither tracked nor copied by the build).
3. `git add assets/large/<file>` and check `git lfs ls-files` lists it. If it does not, it went in as plain git: stop.
4. Add its record to `docs/media-rights.json` (the rights gate reads git-tracked files; run it after `git add`).
5. Reference it as `/assets/large/<file>`. Keep it well under 25 MiB per file.
6. Push. git-lfs uploads the object before git publishes the commit; if the upload fails, nothing is published.

**Agent sessions:** the sandbox proxy blocks `lfs.github.com` by default, so the LFS upload fails at the verify call. The environment network policy needs that one host allowed (done for the owner's Default environment on 2026-11-28).

## Rollback

Delete the LFS block from `.gitattributes`. Files already committed as pointers stay as pointers in history; remove them with `git rm`. The guard may stay: with no LFS files it passes.

## History

`GAP_ANALYSIS.md` once recorded `.mp4`/`.docx` as "no LFS. Asked and declined". That still holds for existing files (moving them needs a history rewrite, which `CLAUDE.md` §8.2 forbids). The owner asked on 2026-11-28 for LFS to be built for
new large media; this is that, forward-only and confined to `assets/large/`.
