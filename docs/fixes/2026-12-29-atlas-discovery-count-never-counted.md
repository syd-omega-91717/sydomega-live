### The atlas never counted a visited page in production (2026-12-29)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

`omega-portal.js` stored `location.pathname` and compared it with menu addresses ending in `.html`. Production serves
extensionless paths (a fetch of `https://www.sydomega.com/terms.html` on 2026-12-29 ended at `/terms`), so no visit
could match. The local harness serves `.html` paths, which is why the screenshots showed a working count. Both sides
are now normalised. Pinned by `scripts/tests/test_omega_atlas.py`. Visits stored before the fix are normalised on read.
