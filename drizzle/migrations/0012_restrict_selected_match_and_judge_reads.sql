DROP POLICY "Everyone can view tournament matches" ON public.tournament_matches;
DROP POLICY "Partidas são visíveis para todos" ON public.tournament_matches;
CREATE POLICY tournament_matches_select_visible ON public.tournament_matches
FOR SELECT TO authenticated
USING (
  player1_id = (select auth.uid()) OR player2_id = (select auth.uid())
  OR (select public.is_admin((select auth.uid())))
  OR (select public.is_judge((select auth.uid())))
  OR tournament_id IN (SELECT id FROM public.tournaments)
);

DROP POLICY "Juízes são visíveis para todos" ON public.judges;
DROP POLICY "Apenas admins podem gerenciar juízes" ON public.judges;
CREATE POLICY judges_select_authorized ON public.judges FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_admin((select auth.uid()))) OR (select public.is_judge((select auth.uid()))));
CREATE POLICY judges_admin_insert ON public.judges FOR INSERT TO public WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY judges_admin_update ON public.judges FOR UPDATE TO public USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY judges_admin_delete ON public.judges FOR DELETE TO public USING (public.is_admin(auth.uid()));
CREATE INDEX IF NOT EXISTS judges_user_id_idx ON public.judges(user_id);
CREATE INDEX IF NOT EXISTS tournament_matches_tournament_id_read_idx ON public.tournament_matches(tournament_id);
CREATE INDEX IF NOT EXISTS tournament_matches_player1_id_read_idx ON public.tournament_matches(player1_id);
CREATE INDEX IF NOT EXISTS tournament_matches_player2_id_read_idx ON public.tournament_matches(player2_id);

ALTER TABLE public.live_duels ADD CONSTRAINT live_duels_legacy_password_empty CHECK (password IS NULL);
COMMENT ON COLUMN public.live_duels.password IS 'DEPRECATED: passwords are stored only in duel_room_secrets; the compatibility trigger clears this column and a constraint enforces NULL.';