-- Members must not write exam results: a direct insert with passed=true paid 25 sovereign points per row (trg_award_exam_points).
-- Applied to production 2027-01-01 (ledger version 20270101225631) after the owner approved these two statements. Privileges only; SELECT is kept.
-- The postgres owner keeps every privilege, so a server-graded writer still works. Proof: docs/proposed-migrations/*.proof.sql.
revoke insert, update, delete on public.exam_results from public, anon, authenticated;
revoke execute on function public.submit_exam_result(text,integer,integer,text) from public, anon, authenticated, service_role;
