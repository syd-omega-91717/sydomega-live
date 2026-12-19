### Data observatory: a missing column read as OBSERVED ZERO / undefined (2026-12-16)

**Why.** `omega-data-observatory.js` drew every tile with `String(value)` and labelled it `Number(v)>0 ? 'OBSERVED' : 'OBSERVED ZERO'`. A column absent from the read model gives `undefined`, so the tile printed "undefined" under "OBSERVED ZERO". The gap filter `Number(v)===0` is false for `NaN`, so the tile also never reached the GAP list. That is §8.1 class 9 (a number the data model does not support). Found by the 2026-12-16 page audit with a stubbed empty row (`docs/PAGE_PRESENTATION_AUDIT_2026-12-16.md`).

**Fix.** `known(v)` (not null/undefined/'' and finite) and `tile()`: a missing column renders `UNAVAILABLE` / "column not returned by the read model". Observed count and gap list only count known values. The coverage note says how many were unavailable and counted as not observed.

**Verified.** Stub run (`window.__omegaSb`, platform row `{capability_count:5, platform_event_count:0}`): CAPABILITIES `5 OBSERVED`, PLATFORM EVENTS `0 OBSERVED ZERO` and listed in GAPS, the other 6 `UNAVAILABLE`, coverage `12.5% ... (6 unavailable, counted as not observed)`. Member grid behaves the same. `node --check` and `scripts/tests/test_omega_data_observatory.js` pass.

**Not done / not verified.** Not rendered in a browser and not run against the live read models, so whether production ever omits a column is unchecked. The test's old line-5 assertion looked for the view names in the HTML, where they have never been (it failed on `main` before this change, and nothing in CI runs it); it now reads the JS. Unavailable tiles are counted as not observed in the coverage percentage, which is a choice, not a measurement.
