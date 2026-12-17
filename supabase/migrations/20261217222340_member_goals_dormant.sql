-- Life profile, phase 1: member goals and dreams. DORMANT: flag life_profile_enabled ships false and the write policies
-- require it. Private to the member: no is_platform_owner() read policy (docs/life-profile/PLAN.md, decision 5).
begin;

insert into public.platform_settings (key, bool_value)
values ('life_profile_enabled', false)
on conflict (key) do nothing;

create table if not exists public.member_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('goal', 'dream')),
  title text not null check (char_length(title) between 1 and 140),
  note text check (note is null or char_length(note) <= 2000),
  horizon text not null default 'someday' check (horizon in ('week', 'month', 'year', 'someday')),
  status text not null default 'active' check (status in ('active', 'done', 'dropped')),
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists member_goals_user_idx on public.member_goals (user_id, status, created_at desc);

alter table public.member_goals enable row level security;

drop policy if exists member_goals_select_own on public.member_goals;
create policy member_goals_select_own on public.member_goals
  for select to authenticated using (user_id = auth.uid());

drop policy if exists member_goals_insert_own on public.member_goals;
create policy member_goals_insert_own on public.member_goals
  for insert to authenticated
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_enabled'));

drop policy if exists member_goals_update_own on public.member_goals;
create policy member_goals_update_own on public.member_goals
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_enabled'));

-- Erasure is always allowed, flag or not.
drop policy if exists member_goals_delete_own on public.member_goals;
create policy member_goals_delete_own on public.member_goals
  for delete to authenticated using (user_id = auth.uid());

-- A grant is checked before row security: revoke the defaults, then grant only what the page uses. INSERT/UPDATE exclude
-- user_id, id and created_at, so ownership cannot be spoofed or reassigned.
revoke all on table public.member_goals from public, anon, authenticated;
grant select on table public.member_goals to authenticated;
grant insert (kind, title, note, horizon, status, target_date) on table public.member_goals to authenticated;
grant update (kind, title, note, horizon, status, target_date, updated_at) on table public.member_goals to authenticated;
grant delete on table public.member_goals to authenticated;

commit;
