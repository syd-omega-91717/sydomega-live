-- Life profile, phase 5: the people in a member's life, kept to the minimum (owner decision 2026-12-17: "first name plus a
-- relationship label only"). DORMANT behind its own flag. Private to the member: no is_platform_owner() read policy
-- (docs/life-profile/PLAN.md, decision 5). By design there is NO free-text note, surname, phone, email, address, date of birth,
-- or any other field about the other person: the only other columns describe the MEMBER's own plan to stay in touch
-- (last contact date, a cadence in days). That is what keeps third-party data to a first name and a label.
insert into public.platform_settings (key, bool_value)
values ('life_profile_people_enabled', false)
on conflict (key) do nothing;

create table if not exists public.member_people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  relationship text not null check (relationship in ('partner', 'parent', 'child', 'sibling', 'relative', 'friend', 'colleague', 'mentor', 'other')),
  last_contact_on date,
  keep_in_touch_days smallint check (keep_in_touch_days is null or keep_in_touch_days between 1 and 365),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists member_people_user_idx on public.member_people (user_id, created_at desc);

alter table public.member_people enable row level security;

drop policy if exists member_people_select_own on public.member_people;
create policy member_people_select_own on public.member_people
  for select to authenticated using (user_id = auth.uid());

drop policy if exists member_people_insert_own on public.member_people;
create policy member_people_insert_own on public.member_people
  for insert to authenticated
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_people_enabled'));

drop policy if exists member_people_update_own on public.member_people;
create policy member_people_update_own on public.member_people
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_people_enabled'));

-- Erasure is always allowed, flag or not.
drop policy if exists member_people_delete_own on public.member_people;
create policy member_people_delete_own on public.member_people
  for delete to authenticated using (user_id = auth.uid());

-- A grant is checked before row security: revoke the defaults, then grant only what the page uses. INSERT/UPDATE exclude
-- user_id, id and created_at, so ownership cannot be spoofed or reassigned.
revoke all on table public.member_people from public, anon, authenticated;
grant select on table public.member_people to authenticated;
grant insert (first_name, relationship, last_contact_on, keep_in_touch_days) on table public.member_people to authenticated;
grant update (first_name, relationship, last_contact_on, keep_in_touch_days, updated_at) on table public.member_people to authenticated;
grant delete on table public.member_people to authenticated;
