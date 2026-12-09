-- KYC submission is byte-validated by the authenticated content-ingest Edge Function.
-- The old member-callable RPC is an alternate path around that validation.
-- Keep the intake flag off until legal/provider approval; make the Edge Function
-- the only API path to the existing KYC state transition.

begin;

-- The public SECURITY INVOKER wrapper calls this private bridge as service_role.
-- Grant schema resolution only to the server role; no client role gains access.
grant usage on schema private to service_role;

-- Keep the bridge invoker-only with the minimum profile columns it reads/writes.
grant select (id, kyc_status, kyc_doc_path, access_approved, is_owner)
  on table public.profiles to service_role;
grant update (kyc_status, kyc_doc_path, kyc_submitted_at, kyc_consent_at, kyc_reviewed_at, kyc_doc_purged_at)
  on table public.profiles to service_role;

-- No client may call the legacy member RPC directly after this migration.
drop function if exists public.submit_kyc(text, boolean);
drop function if exists private.submit_kyc(text, boolean);

create or replace function private.submit_kyc_from_ingest(
  p_user_id uuid,
  p_doc_path text,
  p_consent boolean,
  p_aal2 boolean
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $function$
declare
  prof record;
begin
  -- This bridge is callable only by the service-role client inside the
  -- JWT-verified content-ingest Edge Function.
  -- Check the effective PostgREST role, not JWT payload text: opaque sb_secret keys are not JWTs.
  if current_user <> 'service_role' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'signed_out');
  end if;
  if p_aal2 is not true then
    return jsonb_build_object('ok', false, 'error', 'aal2_required');
  end if;
  if not coalesce(private.get_platform_flag('kyc_intake_enabled'), false) then
    return jsonb_build_object('ok', false, 'error', 'intake_closed');
  end if;
  if not coalesce(private.get_platform_flag('kyc_document_scan_enabled'), false) then
    return jsonb_build_object('ok', false, 'error', 'kyc_scanning_unavailable');
  end if;
  if not coalesce(private.get_platform_flag('kyc_provider_approved'), false) then
    return jsonb_build_object('ok', false, 'error', 'kyc_provider_not_approved');
  end if;
  if p_consent is not true then
    return jsonb_build_object('ok', false, 'error', 'consent_required');
  end if;
  if p_doc_path is null or p_doc_path !~ ('^' || p_user_id::text || '/[^/]{1,255}$') then
    return jsonb_build_object('ok', false, 'error', 'bad_path');
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'uploads'
      and o.name = p_doc_path
      and o.owner_id = p_user_id::text
  ) then
    return jsonb_build_object('ok', false, 'error', 'no_document');
  end if;

  select id, kyc_status, kyc_doc_path, access_approved, is_owner
    into prof
    from public.profiles
   where id = p_user_id
   for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'no_profile');
  end if;
  if not (coalesce(prof.access_approved, false) or coalesce(prof.is_owner, false)) then
    return jsonb_build_object('ok', false, 'error', 'not_approved');
  end if;
  if prof.kyc_status = 'verified' then
    return jsonb_build_object('ok', false, 'error', 'already_verified');
  end if;

  update public.profiles
     set kyc_status = 'submitted',
         kyc_doc_path = p_doc_path,
         kyc_submitted_at = now(),
         kyc_consent_at = now(),
         kyc_reviewed_at = null,
         kyc_doc_purged_at = null
   where id = p_user_id;

  return jsonb_build_object(
    'ok', true,
    'status', 'submitted',
    'replaced', case when prof.kyc_doc_path is distinct from p_doc_path then prof.kyc_doc_path end
  );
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
