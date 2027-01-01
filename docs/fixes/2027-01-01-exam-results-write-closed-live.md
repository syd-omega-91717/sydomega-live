### members can no longer write exam results (2027-01-01)

**Why.** Live read before the change: `authenticated` could insert into `public.exam_results`, the only policy checked `auth.uid() = user_id`, and the `award_points_on_exam` trigger paid 25 points per `passed` row. 3 rows existed, 0 passed; 0 `exam_pass` ledger entries.

**Fix.** Owner approved two `revoke` statements; applied with `apply_migration` as ledger version `20270101225631`.

**Verified.** Live read after: `authenticated` INSERT false, UPDATE false, DELETE false, SELECT true; `anon` INSERT false; EXECUTE on `submit_exam_result` false; 452 ledger versions. Also added the four `member_*` tables to `supabase/live-schema.json` from `information_schema.columns`.

**Not done / not verified.** No insert was attempted as a member. `live-schema.json` and `live-grants.json` were edited for these objects only, not regenerated. `award_points` was not read for a cap.
