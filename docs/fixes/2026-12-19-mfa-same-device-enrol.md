### Owner on a phone could not finish two-factor enrolment (2026-12-19)

**Why.** Reported with a screenshot: tapping Approve on `approvals.html` from a phone showed "Owner actions need
two-factor sign-in, and this account has no authenticator yet", and the owner then "couldn't do it". Approvals are
aal2-gated server-side (`supabase/migrations/20261012150000_omega_family_access.sql:128`), which is intended. The
enrolment UI (`omega-mfa.js` `enrol()`) offered only a QR code and a manual key, and a phone cannot scan a QR shown on
its own screen. The dialog also named a nonexistent "Account tab" (`profile.html:1496` maps `two-factor` to the Security tab).
Which step failed for the owner was not stated; same-device scanning is the likeliest, not confirmed.

**Fix.** After the key, `omega-mfa.js` shows "Open in authenticator app" (an `otpauth://` link, only if the URI really
starts with `otpauth://`) and "Copy key" (clipboard, with a press-and-hold fallback message). `approvals.js` dialog and
toast now say Profile → Security. The server rule is unchanged.

**Verified.** `python3 -m unittest scripts.tests.test_mfa_same_device_enrol` (3 tests); `node --check` on both files.

**Not done / not verified.** Not run in a browser or on a real phone; whether iOS hands `otpauth://` to the owner's
authenticator app depends on the app. Copy key is the fallback.
