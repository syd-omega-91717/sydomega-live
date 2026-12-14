### LADDER showed BELOW GATE 1 when the my_matrix read failed (2026-12-14)

**Why.** `omega-ladder-climb.js` `loadMember` ignored a `my_matrix` error and left `S.me = null`; `paintNow` then printed `BELOW GATE 1`, a rank the page did not know (§8.1 class 9: a failed read shown as a value). The same module already shows a dash for failed medals/trophies/certificates reads.

**Fix.** `S.meFailed` is set on a `my_matrix` error (with a `console.warn`), and the gate label reads `UNAVAILABLE`; the authority figure was already a dash.

**Verified.** New case 2b in `scripts/verify-ladder-climb.js` (`matrix-fails` stub): before the fix `FAIL failed my_matrix read does not claim a rank {"gate":"BELOW GATE 1","auth":"–"}`; after, `ALL PASS`. Live schema check on `ydqhzvvoyufiiqvzcjns` (read-only): every column the page reads exists on `medals`, `trophies`, `certificates`, `profiles`; RLS is on for all four and `authenticated` has SELECT; `my_matrix()` returns `authority numeric` and is executable by `authenticated`, not `anon`.

**Not done / not verified.** Live row contents and what RLS returns for a real member were not read (no member session); a member with no `my_matrix` row still reads `BELOW GATE 1`, which is correct for no progress.
