-- Preserve existing member ownership and feature gates while evaluating auth.uid() once per statement.
-- This is a planner optimization only; it does not broaden access or alter policy semantics.

ALTER POLICY member_daily_entries_delete_own ON public.member_daily_entries
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_daily_entries_insert_own ON public.member_daily_entries
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_daily_enabled'));
ALTER POLICY member_daily_entries_select_own ON public.member_daily_entries
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_daily_entries_update_own ON public.member_daily_entries
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_daily_enabled'));

ALTER POLICY member_goals_delete_own ON public.member_goals
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_goals_insert_own ON public.member_goals
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_enabled'));
ALTER POLICY member_goals_select_own ON public.member_goals
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_goals_update_own ON public.member_goals
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_enabled'));

ALTER POLICY member_people_delete_own ON public.member_people
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_people_insert_own ON public.member_people
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_people_enabled'));
ALTER POLICY member_people_select_own ON public.member_people
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_people_update_own ON public.member_people
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_people_enabled'));

ALTER POLICY member_profile_items_delete_own ON public.member_profile_items
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_profile_items_insert_own ON public.member_profile_items
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_items_enabled'));
ALTER POLICY member_profile_items_select_own ON public.member_profile_items
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY member_profile_items_update_own ON public.member_profile_items
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND get_platform_flag('life_profile_items_enabled'));
