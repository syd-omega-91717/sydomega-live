### Workout dynamic controls have accessible names (2026-11-30)

**Why.** The PR #1651 production artifact quality check reported `workout.html: form control lacks id/name/aria-label`. Source inspection found dynamically generated exercise-name, notes, weight, repetition, RIR and completion controls without accessible names.

**Fix.** Added specific `aria-label` attributes to the six generated control templates. No data collection, persistence, workout logic, or visual layout was changed.

**Verified.** Source-level regression test added at `scripts/tests/test_workout_form_accessibility.py`; CI verification is pending in PR review.

**Not done / not verified.** No local browser render or full `./scripts/ci-local.sh` run was available in this session. Mobile behavior and screen-reader output remain to be verified by CI/browser review.
