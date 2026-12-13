ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.has_active_pro(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = _user_id AND p.account_type = 'pro'
  ) OR EXISTS (
    SELECT 1 FROM public.user_subscriptions us
    WHERE us.user_id = _user_id AND us.is_active = true AND us.expires_at > now()
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_active_pro(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_active_pro(uuid) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.create_normal_tournament(text, text, timestamp with time zone, timestamp with time zone, numeric, numeric, integer, text, boolean);
CREATE FUNCTION public.create_normal_tournament(
  p_name text,
  p_description text,
  p_start_date timestamp with time zone,
  p_end_date timestamp with time zone,
  p_prize_pool numeric,
  p_entry_fee numeric,
  p_max_participants integer,
  p_tournament_type text DEFAULT 'single_elimination',
  p_requires_decklist boolean DEFAULT false,
  p_tcg_type text DEFAULT 'yugioh'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_balance numeric;
  v_tournament_id uuid;
  v_swiss_rounds integer;
  v_verified boolean;
BEGIN
  IF v_user_id IS NULL THEN RETURN json_build_object('success', false, 'message', 'Não autenticado'); END IF;
  IF NOT public.has_active_pro(v_user_id) AND NOT public.is_admin(v_user_id) THEN
    RETURN json_build_object('success', false, 'message', 'A criação de torneios é exclusiva do Duelverse Pro');
  END IF;
  IF p_tournament_type NOT IN ('single_elimination', 'swiss', 'swiss_top4') THEN
    RETURN json_build_object('success', false, 'message', 'Formato de torneio inválido');
  END IF;
  IF p_tcg_type NOT IN ('yugioh', 'genesis', 'rush_duel') THEN
    RETURN json_build_object('success', false, 'message', 'Servidor inválido');
  END IF;
  IF p_max_participants < 2 OR p_entry_fee < 0 OR p_prize_pool < 0 THEN
    RETURN json_build_object('success', false, 'message', 'Configuração inválida');
  END IF;

  SELECT COALESCE(duelcoins_balance, 0) INTO v_balance FROM public.profiles WHERE user_id = v_user_id;
  IF v_balance IS NULL THEN RETURN json_build_object('success', false, 'message', 'Perfil não encontrado'); END IF;
  IF p_prize_pool > 0 AND v_balance < p_prize_pool THEN
    RETURN json_build_object('success', false, 'message', 'Saldo insuficiente. Você precisa de ' || p_prize_pool || ' DuelCoins para o prêmio.');
  END IF;
  IF p_tournament_type IN ('swiss', 'swiss_top4') THEN
    IF p_max_participants >= 65 THEN v_swiss_rounds := 7;
    ELSIF p_max_participants >= 33 THEN v_swiss_rounds := 6;
    ELSIF p_max_participants >= 17 THEN v_swiss_rounds := 5;
    ELSIF p_max_participants >= 9 THEN v_swiss_rounds := 4;
    ELSE v_swiss_rounds := 3;
    END IF;
  END IF;

  v_verified := public.is_admin(v_user_id);
  IF p_prize_pool > 0 THEN
    UPDATE public.profiles SET duelcoins_balance = duelcoins_balance - p_prize_pool WHERE user_id = v_user_id;
    INSERT INTO public.duelcoins_transactions (sender_id, amount, transaction_type, description)
    VALUES (v_user_id, p_prize_pool, 'tournament_prize_deposit', 'Depósito de prêmio para torneio: ' || p_name);
  END IF;
  INSERT INTO public.tournaments (
    name, description, start_date, end_date, prize_pool, entry_fee,
    max_participants, status, created_by, tournament_type, total_rounds,
    tcg_type, requires_decklist, is_verified
  ) VALUES (
    p_name, p_description, p_start_date, p_end_date, p_prize_pool, p_entry_fee,
    p_max_participants, 'upcoming', v_user_id, p_tournament_type, v_swiss_rounds,
    p_tcg_type, p_requires_decklist, v_verified
  ) RETURNING id INTO v_tournament_id;
  RETURN json_build_object('success', true, 'tournament_id', v_tournament_id, 'is_verified', v_verified, 'message', 'Torneio criado com sucesso!');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_normal_tournament(text,text,timestamp with time zone,timestamp with time zone,numeric,numeric,integer,text,boolean,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_normal_tournament(text,text,timestamp with time zone,timestamp with time zone,numeric,numeric,integer,text,boolean,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.register_tournament_participant(p_tournament_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_tournament record;
  v_balance numeric;
  v_count integer;
BEGIN
  IF v_user_id IS NULL THEN RETURN json_build_object('success', false, 'message', 'Não autorizado'); END IF;
  SELECT * INTO v_tournament FROM public.tournaments WHERE id = p_tournament_id FOR UPDATE;
  IF v_tournament.id IS NULL THEN RETURN json_build_object('success', false, 'message', 'Torneio não encontrado'); END IF;
  IF EXISTS (SELECT 1 FROM public.tournament_participants WHERE tournament_id = p_tournament_id AND user_id = v_user_id) THEN
    RETURN json_build_object('success', false, 'message', 'Você já está inscrito neste torneio');
  END IF;
  IF v_tournament.created_by = v_user_id THEN RETURN json_build_object('success', false, 'message', 'Você não pode se inscrever no seu próprio torneio'); END IF;
  IF v_tournament.status <> 'upcoming' THEN RETURN json_build_object('success', false, 'message', 'Este torneio não está aceitando inscrições'); END IF;
  SELECT count(*) INTO v_count FROM public.tournament_participants WHERE tournament_id = p_tournament_id;
  IF v_count >= v_tournament.max_participants THEN RETURN json_build_object('success', false, 'message', 'Torneio lotado'); END IF;

  SELECT duelcoins_balance INTO v_balance FROM public.profiles WHERE user_id = v_user_id FOR UPDATE;
  IF v_balance IS NULL THEN RETURN json_build_object('success', false, 'message', 'Perfil não encontrado'); END IF;
  IF v_tournament.entry_fee > 0 AND v_balance < v_tournament.entry_fee THEN
    RETURN json_build_object('success', false, 'message', 'Saldo insuficiente. Você precisa de ' || v_tournament.entry_fee || ' DuelCoins');
  END IF;

  INSERT INTO public.tournament_participants (tournament_id, user_id, status) VALUES (p_tournament_id, v_user_id, 'registered');
  IF v_tournament.entry_fee > 0 THEN
    UPDATE public.profiles SET duelcoins_balance = duelcoins_balance - v_tournament.entry_fee WHERE user_id = v_user_id;
    UPDATE public.tournaments SET prize_pool = prize_pool + v_tournament.entry_fee WHERE id = p_tournament_id;
    INSERT INTO public.duelcoins_transactions (sender_id, receiver_id, amount, transaction_type, tournament_id, description)
    VALUES (v_user_id, null, v_tournament.entry_fee, 'tournament_entry', p_tournament_id, 'Inscrição no torneio: ' || v_tournament.name);
  END IF;
  RETURN json_build_object('success', true, 'message', CASE WHEN v_tournament.entry_fee > 0 THEN 'Inscrição realizada! ' || v_tournament.entry_fee || ' DuelCoins pagos.' ELSE 'Inscrição realizada com sucesso!' END);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.register_tournament_participant(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.register_tournament_participant(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.recalc_tournament_stats_internal(p_tournament_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.tournament_participants SET wins = 0, losses = 0, draws = 0, score = 0 WHERE tournament_id = p_tournament_id;
  UPDATE public.tournament_participants tp
     SET wins = sub.wins, losses = sub.losses, draws = 0, score = sub.wins * 3
    FROM (
      SELECT user_id, COUNT(*) FILTER (WHERE outcome = 'win')::int AS wins, COUNT(*) FILTER (WHERE outcome = 'loss')::int AS losses
      FROM (
        SELECT player1_id AS user_id, CASE WHEN player1_result = 'win' THEN 'win' WHEN player1_result = 'loss' THEN 'loss' ELSE NULL END AS outcome
        FROM public.tournament_matches WHERE tournament_id = p_tournament_id AND status = 'completed' AND player1_id IS NOT NULL
        UNION ALL
        SELECT player2_id AS user_id, CASE WHEN player2_result = 'win' THEN 'win' WHEN player2_result = 'loss' THEN 'loss' ELSE NULL END AS outcome
        FROM public.tournament_matches WHERE tournament_id = p_tournament_id AND status = 'completed' AND player2_id IS NOT NULL
      ) src WHERE outcome IS NOT NULL GROUP BY user_id
    ) sub
   WHERE tp.tournament_id = p_tournament_id AND tp.user_id = sub.user_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.recalc_tournament_stats_internal(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_match_result(p_match_id uuid, p_result text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_match record;
BEGIN
  IF p_result NOT IN ('player1_win', 'player2_win', 'double_loss') THEN RETURN json_build_object('success', false, 'message', 'Resultado inválido'); END IF;
  SELECT tm.*, t.created_by INTO v_match FROM public.tournament_matches tm JOIN public.tournaments t ON t.id = tm.tournament_id WHERE tm.id = p_match_id;
  IF v_match.id IS NULL THEN RETURN json_build_object('success', false, 'message', 'Partida não encontrada'); END IF;
  IF v_match.created_by <> auth.uid() AND NOT public.is_admin(auth.uid()) THEN RETURN json_build_object('success', false, 'message', 'Sem permissão'); END IF;
  IF v_match.player1_id IS NULL OR v_match.player2_id IS NULL THEN RETURN json_build_object('success', false, 'message', 'O resultado exige dois jogadores'); END IF;
  UPDATE public.tournament_matches SET
    winner_id = CASE WHEN p_result = 'player1_win' THEN player1_id WHEN p_result = 'player2_win' THEN player2_id ELSE NULL END,
    status = 'completed',
    player1_result = CASE WHEN p_result = 'player1_win' THEN 'win' ELSE 'loss' END,
    player2_result = CASE WHEN p_result = 'player2_win' THEN 'win' ELSE 'loss' END,
    player1_reported = true, player2_reported = true
  WHERE id = p_match_id;
  PERFORM public.recalc_tournament_stats_internal(v_match.tournament_id);
  RETURN json_build_object('success', true, 'message', 'Resultado atualizado');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_match_result(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_match_result(uuid,text) TO authenticated;

UPDATE public.tournaments t SET is_verified = true
WHERE EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = t.created_by AND ur.role = 'admin');
