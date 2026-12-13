ALTER TABLE public.live_duels ADD COLUMN IF NOT EXISTS server_format text NOT NULL DEFAULT 'tcg_ocg';
ALTER TABLE public.live_duels ADD COLUMN IF NOT EXISTS duel_mode text NOT NULL DEFAULT 'webcam';
ALTER TABLE public.live_duels ADD CONSTRAINT live_duels_server_format_check CHECK (server_format IN ('master_duel', 'tcg_ocg'));
ALTER TABLE public.live_duels ADD CONSTRAINT live_duels_duel_mode_check CHECK (duel_mode IN ('webcam', 'digital'));

CREATE TABLE public.duel_room_occupants (
  duel_id uuid NOT NULL REFERENCES public.live_duels(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('participant', 'spectator', 'judge')),
  last_seen timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (duel_id, session_id)
);
GRANT SELECT ON public.duel_room_occupants TO authenticated;
GRANT ALL ON public.duel_room_occupants TO service_role;
ALTER TABLE public.duel_room_occupants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own presence and admins see all"
ON public.duel_room_occupants FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

INSERT INTO public.duel_room_occupants (duel_id, session_id, user_id, role)
SELECT id, 'legacy-creator-' || id, creator_id, 'participant' FROM public.live_duels WHERE status IN ('waiting', 'in_progress')
ON CONFLICT DO NOTHING;
INSERT INTO public.duel_room_occupants (duel_id, session_id, user_id, role)
SELECT id, 'legacy-opponent-' || id, opponent_id, 'participant' FROM public.live_duels WHERE status IN ('waiting', 'in_progress') AND opponent_id IS NOT NULL
ON CONFLICT DO NOTHING;
INSERT INTO public.duel_room_occupants (duel_id, session_id, user_id, role)
SELECT id, 'legacy-player3-' || id, player3_id, 'participant' FROM public.live_duels WHERE status IN ('waiting', 'in_progress') AND player3_id IS NOT NULL
ON CONFLICT DO NOTHING;
INSERT INTO public.duel_room_occupants (duel_id, session_id, user_id, role)
SELECT id, 'legacy-player4-' || id, player4_id, 'participant' FROM public.live_duels WHERE status IN ('waiting', 'in_progress') AND player4_id IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.duel_presence_heartbeat(p_duel_id uuid, p_session_id text, p_role text DEFAULT 'participant')
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN RETURN json_build_object('success', false, 'message', 'Não autenticado'); END IF;
  IF p_role NOT IN ('participant', 'spectator', 'judge') THEN RETURN json_build_object('success', false, 'message', 'Papel inválido'); END IF;
  IF length(p_session_id) < 8 OR length(p_session_id) > 100 THEN RETURN json_build_object('success', false, 'message', 'Sessão inválida'); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.live_duels WHERE id = p_duel_id AND status IN ('waiting', 'in_progress')) THEN
    RETURN json_build_object('success', false, 'message', 'Sala não está ativa');
  END IF;
  INSERT INTO public.duel_room_occupants (duel_id, session_id, user_id, role, last_seen)
  VALUES (p_duel_id, p_session_id, v_user_id, p_role, now())
  ON CONFLICT (duel_id, session_id) DO UPDATE SET last_seen = now(), user_id = EXCLUDED.user_id, role = EXCLUDED.role;
  DELETE FROM public.duel_room_occupants WHERE duel_id = p_duel_id AND last_seen < now() - interval '90 seconds';
  RETURN json_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.duel_presence_heartbeat(uuid,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.duel_presence_heartbeat(uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.duel_presence_leave(p_duel_id uuid, p_session_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_remaining integer;
BEGIN
  IF v_user_id IS NULL THEN RETURN json_build_object('success', false, 'message', 'Não autenticado'); END IF;
  DELETE FROM public.duel_room_occupants WHERE duel_id = p_duel_id AND session_id = p_session_id AND user_id = v_user_id;
  DELETE FROM public.duel_room_occupants WHERE duel_id = p_duel_id AND last_seen < now() - interval '90 seconds';

  UPDATE public.live_duels SET opponent_id = null, status = 'waiting'
  WHERE id = p_duel_id AND opponent_id = v_user_id
    AND NOT EXISTS (SELECT 1 FROM public.duel_room_occupants WHERE duel_id = p_duel_id AND user_id = v_user_id);
  UPDATE public.live_duels SET player3_id = null WHERE id = p_duel_id AND player3_id = v_user_id
    AND NOT EXISTS (SELECT 1 FROM public.duel_room_occupants WHERE duel_id = p_duel_id AND user_id = v_user_id);
  UPDATE public.live_duels SET player4_id = null WHERE id = p_duel_id AND player4_id = v_user_id
    AND NOT EXISTS (SELECT 1 FROM public.duel_room_occupants WHERE duel_id = p_duel_id AND user_id = v_user_id);

  SELECT count(*) INTO v_remaining FROM public.duel_room_occupants WHERE duel_id = p_duel_id;
  IF v_remaining = 0 THEN
    DELETE FROM public.live_duels WHERE id = p_duel_id AND status IN ('waiting', 'in_progress');
  END IF;
  RETURN json_build_object('success', true, 'room_deleted', v_remaining = 0, 'remaining', v_remaining);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.duel_presence_leave(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.duel_presence_leave(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cleanup_empty_duel_rooms()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_deleted integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  DELETE FROM public.duel_room_occupants WHERE last_seen < now() - interval '90 seconds';
  DELETE FROM public.live_duels d
  WHERE d.status IN ('waiting', 'in_progress') AND d.created_at < now() - interval '2 minutes'
    AND NOT EXISTS (SELECT 1 FROM public.duel_room_occupants o WHERE o.duel_id = d.id);
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cleanup_empty_duel_rooms() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cleanup_empty_duel_rooms() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.purchase_marketplace_items(jsonb,text,jsonb) FROM public, anon, authenticated;
