CREATE OR REPLACE FUNCTION public.admin_duelverse_overview(p_period text DEFAULT 'month', p_server text DEFAULT null)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from timestamptz;
  v_steps integer;
  v_interval interval;
  v_trunc text;
  v_result json;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF p_period NOT IN ('month', 'year', 'total') THEN RAISE EXCEPTION 'Período inválido'; END IF;
  IF p_server IS NOT NULL AND p_server NOT IN ('yugioh', 'genesis', 'rush_duel') THEN RAISE EXCEPTION 'Servidor inválido'; END IF;

  v_from := CASE p_period WHEN 'month' THEN now() - interval '30 days' WHEN 'year' THEN now() - interval '12 months' ELSE null END;
  v_steps := CASE p_period WHEN 'month' THEN 30 WHEN 'year' THEN 12 ELSE 5 END;
  v_interval := CASE p_period WHEN 'month' THEN interval '1 day' WHEN 'year' THEN interval '1 month' ELSE interval '1 year' END;
  v_trunc := CASE p_period WHEN 'month' THEN 'day' WHEN 'year' THEN 'month' ELSE 'year' END;

  WITH server_users AS (
    SELECT p.user_id FROM public.profiles p
    WHERE p_server IS NULL OR EXISTS (SELECT 1 FROM public.tcg_profiles tp WHERE tp.user_id = p.user_id AND tp.tcg_type = p_server)
  ), buckets AS (
    SELECT
      date_trunc(v_trunc, now()) - ((v_steps - 1 - i) * v_interval) AS bucket_start,
      date_trunc(v_trunc, now()) - ((v_steps - 1 - i) * v_interval) + v_interval AS bucket_end
    FROM generate_series(0, v_steps - 1) AS i
  ), series AS (
    SELECT b.bucket_start AS period,
      (SELECT count(*) FROM server_users su JOIN public.profiles p ON p.user_id = su.user_id WHERE p.created_at >= b.bucket_start AND p.created_at < b.bucket_end)::int AS new_users,
      (SELECT count(*) FROM public.tournaments t WHERE (p_server IS NULL OR t.tcg_type = p_server) AND t.created_at >= b.bucket_start AND t.created_at < b.bucket_end)::int AS tournaments,
      (SELECT COALESCE(sum(dt.amount), 0) FROM public.duelcoins_transactions dt
       JOIN server_users su ON su.user_id = dt.sender_id
       LEFT JOIN public.tournaments t ON t.id = dt.tournament_id
       WHERE dt.transaction_type IN ('subscription', 'tournament_entry')
         AND (dt.transaction_type <> 'tournament_entry' OR p_server IS NULL OR t.tcg_type = p_server)
         AND dt.created_at >= b.bucket_start AND dt.created_at < b.bucket_end) AS revenue_dc
    FROM buckets b
  )
  SELECT json_build_object(
    'period', p_period,
    'server', COALESCE(p_server, 'all'),
    'users_total', (SELECT count(*) FROM server_users),
    'new_users', (SELECT count(*) FROM server_users su JOIN public.profiles p ON p.user_id = su.user_id WHERE v_from IS NULL OR p.created_at >= v_from),
    'pro_users', (SELECT count(*) FROM server_users su JOIN public.profiles p ON p.user_id = su.user_id WHERE p.account_type = 'pro'),
    'free_users', (SELECT count(*) FROM server_users su JOIN public.profiles p ON p.user_id = su.user_id WHERE p.account_type <> 'pro'),
    'tournaments_total', (SELECT count(*) FROM public.tournaments t WHERE (p_server IS NULL OR t.tcg_type = p_server) AND (v_from IS NULL OR t.created_at >= v_from)),
    'pro_revenue_dc', (SELECT COALESCE(sum(dt.amount), 0) FROM public.duelcoins_transactions dt JOIN server_users su ON su.user_id = dt.sender_id WHERE dt.transaction_type = 'subscription' AND (v_from IS NULL OR dt.created_at >= v_from)),
    'tournament_revenue_dc', (SELECT COALESCE(sum(dt.amount), 0) FROM public.duelcoins_transactions dt JOIN public.tournaments t ON t.id = dt.tournament_id WHERE dt.transaction_type = 'tournament_entry' AND (p_server IS NULL OR t.tcg_type = p_server) AND (v_from IS NULL OR dt.created_at >= v_from)),
    'series', (SELECT json_agg(series ORDER BY period) FROM series)
  ) INTO v_result;
  RETURN v_result;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_duelverse_overview(text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_duelverse_overview(text,text) TO authenticated;
