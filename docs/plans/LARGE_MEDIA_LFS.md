# Large media and Git LFS: what exists, what is proven, what is not

**Status (2026-11-28): the lane and its safety rails are built. LFS itself is UNPROVEN on this platform.** Nothing is tracked
in LFS yet, no existing file was converted, and the first real LFS file must pass the self-test below before anyone relies on it.

## What was built

| piece | where | what it does |
|---|---|---|
| LFS lane | `.gitattributes` (last block) | Sends `assets/large/**/*.{mp4,webm,mp3,wav,jpg,png,webp}` through Git LFS. Nothing else. A README or `.gitkeep` in that directory stays plain text; `git check-attr filter -- <path>` shows it. |
| Pointer guard | `scripts/lfs-pointer-guard.py`, called from `scripts/vercel-build.sh` right after the copy step | Fails the production build, loudly, if any file in `public/` is an LFS pointer (a ~130-byte text file). Without it a build host that did not fetch LFS objects would copy the pointer under the real filename, print `VERCEL_BUILD=PASS`, and serve a 200 whose body is text. |
| Tests | `scripts/tests/test_lfs_pointer_guard.py` | A planted pointer fails, ordinary files pass, the build calls the guard after the copy and exits 1 on failure, and no LFS rule exists outside `assets/large/`. Mutation-checked: breaking the guard or removing the build call fails the tests. |

Verified end to end on 2026-11-28 in an isolated copy of the repo: a clean `bash scripts/vercel-build.sh` printed
`LFS POINTER GUARD: PASS` and `VERCEL_BUILD=PASS` (1,261 files in `public/`); with a planted pointer at
`assets/large/selftest.mp4` the same build exited 1 with `VERCEL_BUILD=FAIL Git LFS pointer files would be deployed`.

## What is proven and what is not

- **Proven:** the guard and the build wiring (above). The lane is narrow (`git check-attr`). Cloudflare Pages caps a single asset at **25 MiB**
  (Cloudflare's limits page), far above anything this repo serves.
- **Reachable, not proven:** from the agent sandbox GitHub's LFS API answered (HTTP 422 to an empty batch request) and the LFS storage host
  answered with its own XML 403 (an origin response, not a proxy refusal). No LFS object was uploaded, so a real push is untested.
- **Not proven: that Cloudflare Pages fetches LFS objects during its clone.** Cloudflare's own documentation read for this change says nothing
  definitive. Community reports are mixed (a 2021 thread reports a build failure; a later thread reports LFS files under the limit deploying
  and larger ones being dropped; a 2023 third-party README says builds fail unless LFS fetching is turned off). Treat it as *likely works under
  25 MiB, unverified*. Until the self-test passes, the guard is what stands between a pointer and production.
- **Not done on purpose:** no existing binary was moved. `SYDOMEGA91717_DEMOD-1-.mp4`, `assets/movies/*.mp4` and `assets/series/*.mp4` stay plain git; moving them
  needs a history rewrite, which `CLAUDE.md` §8.2 forbids. They keep bloating clones; that debt is unchanged.
- **Not done:** CI checkouts do not set `lfs: true`. The guard will say so (loudly) the first time a build runs without LFS objects; add `with: lfs: true` to the
  jobs that build the artifact then.

## Adding a large file (after the self-test has passed)

1. Once per machine: `git lfs install` (install the git-lfs client first).
2. Put the file under `assets/large/` with one of the tracked extensions. Others (for example `.mov`) are not tracked and the build does not copy them.
3. `git add assets/large/<file>` then `git lfs ls-files` must list it. If it does not, it was added as plain git: stop.
4. Reference it as `/assets/large/<file>`. Add its record to `docs/media-rights.json` (the rights gate reads git-tracked files).
5. Open the PR as a draft and look at the preview: the URL must return the real bytes, not a pointer.

## The self-test (do this before relying on LFS)

Add one tiny file, such as a 1x1 PNG at `assets/large/lfs-selftest.png`, in a draft PR that is **not** meant to merge. Then:

- If Cloudflare Pages fetches LFS objects: the build passes and `<preview>/assets/large/lfs-selftest.png` returns bytes starting `89 50 4E 47`.
- If it does not: the guard fails the build (`VERCEL_BUILD=FAIL Git LFS pointer files would be deployed`) and the PR check goes red. That is the guard working, not a regression.
- If the git push itself fails at the LFS upload: nothing was published (git-lfs uploads objects before the push). Check the host is reachable from where you push.

## Rollback

Delete the LFS block from `.gitattributes`. Files already committed as LFS pointers stay as pointers in history; remove them with `git rm`. The guard may stay: with no LFS files it passes.

## Limits to know

GitHub's LFS has storage and bandwidth quotas on the free tier; check the current figures before relying on it. Every clone and CI job that needs the media needs the git-lfs
client and LFS fetching on. Cloudflare Pages: 25 MiB per asset and 20,000 files per deployment.

## History of the decision

`GAP_ANALYSIS.md` recorded `.mp4`/`.docx` as "no LFS. Asked and declined", with the cost that fixing existing files needs a history rewrite. That still holds for existing files. The owner asked on
2026-11-28 for LFS to be built for new large media, which is what this adds: forward-only, in one directory.
