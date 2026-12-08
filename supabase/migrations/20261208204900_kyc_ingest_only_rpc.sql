-- KYC submission is byte-validated by the authenticated content-ingest Edge Function.
-- The old member-callable RPC is an alternate path around that validation.
-- Keep the existing private business logic, but make it reachable only through
-- a service-role bridge that receives a user identity and AAL2 result from the
-- JWT-verified Edge Function. Intake remains disabled by default.

begin;

revoke execute on function public.submit_kyc(text, boolean)
  from public, anon, authenticated, service_role;
revoke execute on function private.submit_kyc(text, boolean)
  from public, anon, authenticated, service_role;

create or replace function private.submit_kyc_from_ingest(
  p_user_id uuid,
  p_doc_path text,
  p_consent boolean,
  p_aal2 boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_previous_claims text := current_setting('request.jwt.claims', true);
  v_previous_sub text := current_setting('request.jwt.claim.sub', true);
  v_previous_role text := current_setting('request.jwt.claim.role', true);
  v_result jsonb;
begin
  -- Only the JWT-verified Edge Function's service-role client may enter.
  if coalesce(auth.role(), '') <> 'service_role' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'signed_out');
  end if;
  if p_aal2 is not true then
    return jsonb_build_object('ok', false, 'error', 'aal2_required');
  end if;

  -- The service-role bridge is the only caller allowed to establish these
  -- transaction-local claims. private.submit_kyc continues to enforce the
  -- existing auth.uid(), AAL2, consent, intake, approval and object-owner rules.
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object(
      'sub', p_user_id::text,
      'role', 'authenticated',
      'aal', 'aal2'
    )::text,
    true
  );
  perform set_config('request.jwt.claim.sub', p_user_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);

  v_result := private.submit_kyc(p_doc_path, p_consent);

  -- Do not leak the impersonated member context into subsequent work in this
  -- transaction.
  perform set_config('request.jwt.claims', coalesce(v_previous_claims, '{}'), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_previous_sub, ''), true);
  perform set_config('request.jwt.claim.role', coalesce(v_previous_role, ''), true);
  return v_result;
exception when others then
  return jsonb_build_object('ok', false, 'error', 'kyc_submission_failed');
end;
$function$;

revoke execute on function private.submit_kyc_from_ingest(uuid, text, boolean, boolean)
  from public, anon, authenticated;
grant execute on function private.submit_kyc_from_ingest(uuid, text, boolean, boolean)
  to service_role;

create or replace function public.submit_kyc_from_ingest(
  p_user_id uuid,
  p_doc_path text,
  p_consent boolean,
  p_aal2 boolean
)
returns jsonb
language sql
security invoker
set search_path = public, pg_temp
as $function$
  select private.submit_kyc_from_ingest(p_user_id, p_doc_path, p_consent, p_aal2)
$function$;

revoke execute on function public.submit_kyc_from_ingest(uuid, text, boolean, boolean)
  from public, anon, authenticated;
grant execute on function public.submit_kyc_from_ingest(uuid, text, boolean, boolean)
  to service_role;

commit;
