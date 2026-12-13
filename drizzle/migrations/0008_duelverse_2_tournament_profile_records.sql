CREATE OR REPLACE FUNCTION public.apply_tournament_profile_outcome(p_user_id uuid, p_tcg_type text, p_result text, p_sign integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL OR p_result NOT IN ('win', 'loss') OR p_sign NOT IN (-1, 1) THEN RETURN; END IF;
  IF p_result = 'win' THEN
    UPDATE public.profiles SET wins = GREATEST(0, wins + p_sign) WHERE user_id = p_user_id;
    UPDATE public.tcg_profiles SET wins = GREATEST(0, wins + p_sign) WHERE user_id = p_user_id AND tcg_type = p_tcg_type;
  ELSE
    UPDATE public.profiles SET losses = GREATEST(0, losses + p_sign) WHERE user_id = p_user_id;
    UPDATE public.tcg_profiles SET losses = GREATEST(0, losses + p_sign) WHERE user_id = p_user_id AND tcg_type = p_tcg_type;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.apply_tournament_profile_outcome(uuid,text,text,integer) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_tournament_profile_record()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tcg text;
  v_old_p1 text;
  v_old_p2 text;
  v_new_p1 text;
  v_new_p2 text;
  v_changed boolean;
BEGIN
  SELECT tcg_type INTO v_tcg FROM public.tournaments WHERE id = NEW.tournament_id;
  v_new_p1 := COALESCE(NEW.player1_result, CASE WHEN NEW.winner_id = NEW.player1_id THEN 'win' WHEN NEW.winner_id = NEW.player2_id THEN 'loss' ELSE NULL END);
  v_new_p2 := COALESCE(NEW.player2_result, CASE WHEN NEW.winner_id = NEW.player2_id THEN 'win' WHEN NEW.winner_id = NEW.player1_id THEN 'loss' ELSE NULL END);

  IF TG_OP = 'UPDATE' THEN
    v_old_p1 := COALESCE(OLD.player1_result, CASE WHEN OLD.winner_id = OLD.player1_id THEN 'win' WHEN OLD.winner_id = OLD.player2_id THEN 'loss' ELSE NULL END);
    v_old_p2 := COALESCE(OLD.player2_result, CASE WHEN OLD.winner_id = OLD.player2_id THEN 'win' WHEN OLD.winner_id = OLD.player1_id THEN 'loss' ELSE NULL END);
    v_changed := NEW.status IS DISTINCT FROM OLD.status OR NEW.winner_id IS DISTINCT FROM OLD.winner_id
      OR NEW.player1_result IS DISTINCT FROM OLD.player1_result OR NEW.player2_result IS DISTINCT FROM OLD.player2_result;
    IF v_changed AND OLD.status = 'completed' THEN
      PERFORM public.apply_tournament_profile_outcome(OLD.player1_id, v_tcg, v_old_p1, -1);
      PERFORM public.apply_tournament_profile_outcome(OLD.player2_id, v_tcg, v_old_p2, -1);
    END IF;
  ELSE
    v_changed := true;
  END IF;

  IF v_changed AND NEW.status = 'completed' THEN
    PERFORM public.apply_tournament_profile_outcome(NEW.player1_id, v_tcg, v_new_p1, 1);
    PERFORM public.apply_tournament_profile_outcome(NEW.player2_id, v_tcg, v_new_p2, 1);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS sync_tournament_profile_record ON public.tournament_matches;
CREATE TRIGGER sync_tournament_profile_record
AFTER INSERT OR UPDATE OF status, winner_id, player1_result, player2_result ON public.tournament_matches
FOR EACH ROW EXECUTE FUNCTION public.sync_tournament_profile_record();
