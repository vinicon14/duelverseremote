CREATE TABLE public.duel_room_secrets (
  duel_id uuid PRIMARY KEY REFERENCES public.live_duels(id) ON DELETE CASCADE,
  password text NOT NULL
);
GRANT ALL ON public.duel_room_secrets TO service_role;
ALTER TABLE public.duel_room_secrets ENABLE ROW LEVEL SECURITY;

INSERT INTO public.duel_room_secrets (duel_id, password)
SELECT id, password FROM public.live_duels WHERE is_private = true AND password IS NOT NULL
ON CONFLICT (duel_id) DO UPDATE SET password = EXCLUDED.password;

CREATE OR REPLACE FUNCTION public.set_duel_room_password(p_duel_id uuid, p_password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN json_build_object('success', false, 'message', 'Não autenticado'); END IF;
  IF length(trim(p_password)) < 3 THEN RETURN json_build_object('success', false, 'message', 'A senha precisa de pelo menos 3 caracteres'); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.live_duels WHERE id = p_duel_id AND creator_id = auth.uid()) THEN
    RETURN json_build_object('success', false, 'message', 'Somente o criador pode definir a senha');
  END IF;
  INSERT INTO public.duel_room_secrets (duel_id, password) VALUES (p_duel_id, trim(p_password))
  ON CONFLICT (duel_id) DO UPDATE SET password = EXCLUDED.password;
  RETURN json_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_duel_room_password(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_duel_room_password(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.verify_duel_room_password(p_duel_id uuid, p_password text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_room record;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  SELECT creator_id, is_private INTO v_room FROM public.live_duels WHERE id = p_duel_id;
  IF v_room.creator_id IS NULL THEN RETURN false; END IF;
  IF v_room.creator_id = auth.uid() OR public.is_admin(auth.uid()) OR NOT v_room.is_private THEN RETURN true; END IF;
  RETURN EXISTS (SELECT 1 FROM public.duel_room_secrets WHERE duel_id = p_duel_id AND password = p_password);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.verify_duel_room_password(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.verify_duel_room_password(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.protect_duel_room_password()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.password IS NOT NULL THEN
    INSERT INTO public.duel_room_secrets (duel_id, password) VALUES (NEW.id, NEW.password)
    ON CONFLICT (duel_id) DO UPDATE SET password = EXCLUDED.password;
    NEW.password := null;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_live_duel_password ON public.live_duels;
CREATE TRIGGER protect_live_duel_password
BEFORE INSERT OR UPDATE OF password ON public.live_duels
FOR EACH ROW EXECUTE FUNCTION public.protect_duel_room_password();
UPDATE public.live_duels SET password = null WHERE password IS NOT NULL;
COMMENT ON COLUMN public.live_duels.password IS 'DEPRECATED: senhas ficam em duel_room_secrets e esta coluna permanece sempre vazia para compatibilidade.';

DROP POLICY IF EXISTS "Users see own presence and admins see all" ON public.duel_room_occupants;
CREATE POLICY "Users see own presence and admins see all"
ON public.duel_room_occupants FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX IF NOT EXISTS duel_room_occupants_user_id_idx ON public.duel_room_occupants(user_id);
CREATE INDEX IF NOT EXISTS duel_room_occupants_last_seen_idx ON public.duel_room_occupants(last_seen);
