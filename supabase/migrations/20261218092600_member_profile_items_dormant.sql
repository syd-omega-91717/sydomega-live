-- Life profile, phase 2: work, interests, concerns and needs (about the member only). DORMANT behind its own flag so it can be
-- switched on independently of goals and dreams. Private to the member: no is_platform_owner() read policy
-- (docs/life-profile/PLAN.md, decision 5). No other people, no money, no health fields by design.
insert into public.platform_settings (key, bool_value)
values ('life_profile_items_enabled', false)
on conflict (key) do nothing;

create table if not exists public.member_profile_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  section text not null check (section in ('work', 'interest', 'concern', 'need')),
  title text not null check (char_length(title) between 1 and 140),
  note text check (note is null or char_length(note) <= 2000),
  status text not null default 'active' check (status in ('active', 'resolved', 'dropped')),
  review_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists member_profile_items_user_idx on public.member_profile_items (user_id, section, status, created_at desc);

alter table public.member_profile_items enable row level security;

drop policy if exists member_profile_items_select_own on public.member_profile_items;
create policy member_profile_items_select_own on public.member_profile_items
  for select to authenticated using (user_id = auth.uid());

drop policy if exists member_profile_items_insert_own on public.member_profile_items;
create policy member_profile_items_insert_own on public.member_profile_items
  for insert to authenticated
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_items_enabled'));

drop policy if exists member_profile_items_update_own on public.member_profile_items;
create policy member_profile_items_update_own on public.member_profile_items
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.get_platform_flag('life_profile_items_enabled'));

-- Erasure is always allowed, flag or not.
drop policy if exists member_profile_items_delete_own on public.member_profile_items;
create policy member_profile_items_delete_own on public.member_profile_items
  for delete to authenticated using (user_id = auth.uid());

-- A grant is checked before row security: revoke the defaults, then grant only what the page uses. INSERT/UPDATE exclude
-- user_id, id and created_at, so ownership cannot be spoofed or reassigned.
revoke all on table public.member_profile_items from public, anon, authenticated;
grant select on table public.member_profile_items to authenticated;
grant insert (section, title, note, status, review_on) on table public.member_profile_items to authenticated;
grant update (section, title, note, status, review_on, updated_at) on table public.member_profile_items to authenticated;
grant delete on table public.member_profile_items to authenticated;
