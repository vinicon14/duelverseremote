DROP POLICY IF EXISTS party_rooms_select_active ON public.party_rooms;
CREATE POLICY party_rooms_select_visible ON public.party_rooms FOR SELECT TO authenticated
USING (is_active OR host_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

REVOKE SELECT ON public.party_rooms FROM anon, authenticated;
GRANT SELECT (id, name, description, language_code, tcg_type, host_id, is_private, is_active, created_at, updated_at, closed_at) ON public.party_rooms TO authenticated;

CREATE OR REPLACE FUNCTION public.verify_party_room_password(_room_id uuid, _password text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.party_rooms
    WHERE id = _room_id AND is_active
      AND (NOT is_private OR host_id = auth.uid() OR password = _password)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.verify_party_room_password(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_party_room_password(uuid, text) TO authenticated;