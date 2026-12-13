DROP POLICY "Authenticated users view live duels" ON public.live_duels;
CREATE POLICY live_duels_select_visible ON public.live_duels FOR SELECT TO authenticated
USING (
  status IN ('waiting'::public.game_status, 'in_progress'::public.game_status)
  OR NOT is_private
  OR creator_id = (select auth.uid())
  OR opponent_id = (select auth.uid())
  OR player3_id = (select auth.uid())
  OR player4_id = (select auth.uid())
  OR (select public.is_admin((select auth.uid())))
  OR (select public.is_judge((select auth.uid())))
);