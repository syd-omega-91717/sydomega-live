-- Life profile, phase 4: a daily check-in (one row per member per day: optional mood and energy 1-5, a win, a struggle, a plan).
-- DORMANT behind its own flag. Private to the member: no is_platform_owner() read policy (docs/life-profile/PLAN.md, decision 5).
-- Mood and energy are self-ratings, not health data, and the page says so; no medical fields by design. No other people, no money.
insert into public.platform_settings (key, bool_value)
values ('life_profile_daily_enabled', false)
on conflict (key) do nothing;

create table if not exists public.member_daily_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null,
  mood smallint check (mood is null or mood between 1 and 5),
  energy smallint check (energy is null or energy between 1 and 5),
  win text check (win is null or char_length(win) <= 500),
  struggle text check (struggle is null or char_length(struggle) <= 500),
  plan text check (plan is null or char_length(plan) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- one entry per member per day; the page reads then inserts or updates by id, so a second tab fails loudly (23505), never silently
  constraint member_daily_entries_one_per_day unique (user_id, entry_date)
);

alter table public.member_daily_entries enable row level security;

drop policy if exists member_daily_entries_select_own on public.member_daily_entries;
create policy member_daily_entries_select_own on public.member_daily_entries
  for select to authenticated using (user_id = auth.uid());

drop policy if exists member_daily_entries_insert_own on public.member_daily_entries;
create policy member_daily_entries_insert_own on public.member_daily_entries
  for insert to authenticated
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_daily_enabled'));

drop policy if exists member_daily_entries_update_own on public.member_daily_entries;
create policy member_daily_entries_update_own on public.member_daily_entries
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_daily_enabled'));

-- Erasure is always allowed, flag or not.
drop policy if exists member_daily_entries_delete_own on public.member_daily_entries;
create policy member_daily_entries_delete_own on public.member_daily_entries
  for delete to authenticated using (user_id = auth.uid());

-- A grant is checked before row security: revoke the defaults, then grant only what the page uses. INSERT/UPDATE exclude
-- user_id, id and created_at, so ownership cannot be spoofed or reassigned.
revoke all on table public.member_daily_entries from public, anon, authenticated;
grant select on table public.member_daily_entries to authenticated;
grant insert (entry_date, mood, energy, win, struggle, plan) on table public.member_daily_entries to authenticated;
grant update (mood, energy, win, struggle, plan, updated_at) on table public.member_daily_entries to authenticated;
grant delete on table public.member_daily_entries to authenticated;
