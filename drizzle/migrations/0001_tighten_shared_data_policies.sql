DROP POLICY IF EXISTS "All view match history" ON public.match_history;
CREATE POLICY "Players view own match history" ON public.match_history FOR SELECT TO authenticated
USING (auth.uid() = player1_id OR auth.uid() = player2_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "bp_progress_read" ON public.battle_pass_user_progress;
CREATE POLICY "bp_progress_read_own" ON public.battle_pass_user_progress FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can view queue entries" ON public.matchmaking_queue;
CREATE POLICY "View relevant queue entries" ON public.matchmaking_queue FOR SELECT TO authenticated
USING (
  user_id = auth.uid() OR status = 'waiting'
  OR EXISTS (SELECT 1 FROM public.live_duels d WHERE d.id = matchmaking_queue.duel_id AND d.creator_id = auth.uid())
  OR public.is_admin(auth.uid())
);

DROP POLICY IF EXISTS "Anyone authenticated can view matchmaking invites" ON public.matchmaking_invites;
CREATE POLICY "View relevant matchmaking invites" ON public.matchmaking_invites FOR SELECT TO authenticated
USING (host_user_id = auth.uid() OR matched_user_id = auth.uid() OR status = 'open' OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can view reports for their tournaments" ON public.tournament_match_reports;
CREATE POLICY "View reports of own matches or tournaments" ON public.tournament_match_reports FOR SELECT TO authenticated
USING (
  reporter_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.tournament_matches m
    LEFT JOIN public.tournaments t ON t.id = m.tournament_id
    WHERE m.id = tournament_match_reports.match_id
      AND (m.player1_id = auth.uid() OR m.player2_id = auth.uid() OR t.created_by = auth.uid())
  )
);

DROP POLICY IF EXISTS "Ações dos juízes são visíveis para todos" ON public.judge_actions;
CREATE POLICY "Judge actions visible to involved users" ON public.judge_actions FOR SELECT TO authenticated
USING (
  target_user_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR EXISTS (SELECT 1 FROM public.judges j WHERE j.id = judge_actions.judge_id AND j.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Usuários podem ver mensagens de torneios" ON public.tournament_chat_messages;
CREATE POLICY "Tournament members view tournament chat" ON public.tournament_chat_messages FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR EXISTS (SELECT 1 FROM public.tournament_participants p WHERE p.tournament_id = tournament_chat_messages.tournament_id AND p.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.tournaments t WHERE t.id = tournament_chat_messages.tournament_id AND t.created_by = auth.uid())
);

DROP POLICY IF EXISTS "All view chat messages" ON public.chat_messages;
CREATE POLICY "View chat of visible duels" ON public.chat_messages FOR SELECT TO authenticated
USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.live_duels d WHERE d.id = chat_messages.duel_id));

DROP POLICY IF EXISTS "All view players" ON public.players;
CREATE POLICY "View players of visible duels" ON public.players FOR SELECT TO authenticated
USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.live_duels d WHERE d.id = players.duel_id));

DROP POLICY IF EXISTS "party_participants_select_all" ON public.party_participants;
CREATE POLICY "party_participants_select_present" ON public.party_participants FOR SELECT TO authenticated
USING (left_at IS NULL OR user_id = auth.uid() OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Todos podem ver mensagens do chat global" ON public.global_chat_messages;
CREATE POLICY "View recent global chat" ON public.global_chat_messages FOR SELECT TO anon, authenticated
USING (created_at > now() - interval '7 days' OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Anyone authenticated can view voice rooms" ON public.discord_voice_rooms;
DROP POLICY IF EXISTS "Anyone authenticated can view participants" ON public.discord_voice_participants;

DROP POLICY IF EXISTS "Authenticated users can upload marketplace images" ON storage.objects;
CREATE POLICY "Authenticated users can upload marketplace images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'marketplace-images' AND (storage.foldername(name))[1] = 'marketplace' AND (storage.foldername(name))[2] = (select auth.uid()::text));

DROP POLICY IF EXISTS "Authenticated users can upload decklist images" ON storage.objects;
CREATE POLICY "Authenticated users can upload decklist images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'tournament-decklists' AND (storage.foldername(name))[1] = (select auth.uid()::text));