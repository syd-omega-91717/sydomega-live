### Media native module delegates to the shared escaper (2026-11-30)

**Why.** The Contracts workflow and the full Python suite both failed the same invariant on the PR #1659 head: `omega-media-native.js` defined one local HTML escaper while the repository baseline for that module is zero. The repository's shared helper is `window.OmegaEsc`, bootstrapped synchronously by the existing application runtime.

**Fix.**
- Replaced the local encoder with a call-time delegation to `window.OmegaEsc.esc`.
- Kept the existing `esc(value)` function name and every renderer call site unchanged.
- Return an empty string when the shared helper or its `esc` method is unavailable; this preserves fail-closed output rather than emitting unescaped input.
- Added regression tests proving that the module can load before the helper, resolves it when rendering occurs, escapes hostile content, and fails closed if the helper is absent.

**Verified.**
- Source-level edit was committed on branch `fix/media-native-shared-escaper-20261130`.
- The regression tests were added to the existing discovered `test_omega_esc.py` suite.
- GitHub Actions validation is pending; no test pass, merge, or production deployment is claimed yet.

**Not done / not verified.**
- No local full-repository checkout or browser runtime was available in this editing session.
- The PR must pass the escaper ratchet, the focused regression tests, Contracts, full CI, and all required release checks before merge.
- Production deployment SHA and live browser rendering remain unverified.
