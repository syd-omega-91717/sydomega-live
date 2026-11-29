### Vercel Production went red on main when the first LFS file landed (2026-11-29)

**Why.** After #1629 merged (`5f24e7889`), the `Vercel Production` run on `main` failed (run 46207038398) while every other workflow passed. The failing job was `Production promotion`, step "Live site serves this commit and every built route (Cloudflare Pages)". Its log shows the release smoke against `https://www.sydomega.com` passing (`PRODUCTION_SMOKE=PASS`, so Cloudflare was serving `5f24e78`), then its local `vercel-build.sh` run (which only lists built HTML routes, to compare with the live site) failing:

```
LFS POINTER GUARD: FAIL (1 pointer file(s) would be deployed as if they were the real media)
  public/assets/large/agents/agents-showreel.mp4  [oid sha256:4c01abf0... size 2539557]
VERCEL_BUILD=FAIL Git LFS pointer files would be deployed
```

That step checks out without LFS (cheap CI) and it was not on the validation-only list in #1628, so the strict guard fired. It was predicted in #1628's "Not proven" as a Vercel deploy-job risk; the actual site of the failure was this live-check step, not a Vercel deploy.

**Fix.** `.github/workflows/vercel-production.yml`: `OMEGA_LFS_POINTERS_OK: "1"` on that one step (its build output is thrown away; Cloudflare's own build stays strict). `scripts/tests/test_lfs_pointer_guard.py`: the old assertion (flag appears exactly once in this workflow) became a per-step one: the flag is on exactly "Build artifact" and the live-check step, and on no step whose title mentions deploy, immutable or promot.

**Verified.** Pointer-only clone of the merge commit (`GIT_LFS_SKIP_SMUDGE=1`, deploy markers unset), real `bash scripts/vercel-build.sh`: without the flag exit 1 with the same two lines as CI; with `OMEGA_LFS_POINTERS_OK=1` exit 0, `LFS POINTER GUARD: WARN (1 pointer file(s) tolerated ...)`, `VERCEL_BUILD=PASS`. `test_lfs_pointer_guard` 17 tests OK; mutation-checked both ways (flag removed from the live-check step; flag added to "Build immutable production artifact"): each fails the new test.

**Not done / not verified.** The fixed workflow has not run on `main` yet; only a merge will show it green. The step still waits on Cloudflare serving the commit, so a slow Cloudflare build can fail it for an unrelated reason. Whether production serves the video as real bytes is still unconfirmed from the agent side (no way to read the binary through the proxy).
