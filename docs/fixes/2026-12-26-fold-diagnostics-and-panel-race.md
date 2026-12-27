### Fold record panels and stop a closed tab running its script (2026-12-26)

**Why.** Six hub pages (vault, achieve, invest, govern, intel, media) showed record counts and source notes ("0 POLICIES EMPTY",
"Canonical profile axes A/B/C are present") open in the member's view (headless render, this date). Separately, `client_errors`
held one error from the prior 7 days: `/life`, 2026-12-22, a null `#inDate` thrown by sleep.html's inline script inside a panel.
`omega-panels.js` ran a page's inline code after its external scripts loaded, even if the panel had since been torn down.

**Fix.** Each panel sits inside a closed `<details class="omega-diag">` ("Records & sources", key `diag_summary`, seven languages).
Nothing removed. `runScripts` now skips inline and module code when `panel.dead`.

**Verified.** Headless Chromium at 1366 and 390 wide: all panels closed, populated by their scripts, no page errors, no horizontal
overflow. Race: with external scripts delayed and the panel closed mid-load, the previous `omega-panels.js` threw
"Cannot set properties of null (setting 'value')"; the new one threw nothing. `verify-runtime.js` PASS on the 8 touched or related pages.
`ci-local.sh`: `config/omega-page-js-binding-audit.json` was already stale before this change and is regenerated here.

**Not done / not verified.** The production-build step fails in this container because three videos are unfetched Git LFS pointers.
Cosmos and Ascend keep their panels open (they show the member's sign and authority) but still use internal wording.
Not checked on the live site.

**Follow-up (review finding, 2026-12-27).** The `panel.dead` check ran before an inline module was appended, but a module with
imports is evaluated only after they load. `runModule` now gates the module body at evaluation time, and a torn-down panel also
starts no further external script. Reproduced on a blank host page with a delayed import: the previous file threw
"Cannot set properties of null" after close (1.0 s and 3.5 s imports); the new one threw nothing and an open panel still ran.
An external `type=module` file already loading when the tab closes is not covered.
