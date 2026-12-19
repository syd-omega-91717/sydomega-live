### Approved member stuck in a reload loop (2026-12-19)

**Why.** Reported live: a friend the owner had just approved could not get in; the page "reloads continuously".
`omega-chronometer.js` `trialBanner()` calls `location.reload()` 800ms after the countdown reaches 0.
`start_trial_countdown()` (`supabase/migrations/0084_chronometers.sql:84`) returns `seconds_remaining = greatest(0, …)`
for a member who already has `trial_started_at`/`trial_expires_at` and never extends it. An approved member whose
earlier window is over therefore starts every page load at 0, reloads, and starts at 0 again. Nothing rate-limited it
(`omega-sw-register.js` and `bg.js` both have loop guards; this module had none). Cause inferred from code, not
reproduced against the friend's live row.

**Fix.** Reload only if this page actually watched the window run out (`st.sawTimeLeft`), and at most once per 60s
per tab (`sessionStorage['omega_chrono_reload_at']`). A page that starts at 0 leaves expiry handling to the access
guard in `bg.js`.

**Verified.** `python3 -m unittest scripts.tests.test_chronometer_no_reload_loop`: 3 tests fail on the old file, pass on the new.
`node --check omega-chronometer.js` clean.

**Not done / not verified.** Not run in a browser against a stale-trial profile. The friend's `profiles` row was not
inspected: if `is_trial = true` with a past `trial_expires_at`, the owner should use Extend or Grant permanent access
in approvals, otherwise `bg.js` may still bounce them to pending.html (its own loop guard stops that after two hops).
