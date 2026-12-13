CREATE OR REPLACE FUNCTION public.notify_pro_subscription_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.is_active IS DISTINCT FROM OLD.is_active OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
    IF NEW.is_active = true AND NEW.expires_at > now() THEN
      INSERT INTO public.notifications (user_id, type, title, message, data)
      VALUES (NEW.user_id, 'pro_status', 'Duelverse Pro ativo', 'Sua assinatura Pro está ativa. Você já pode criar e gerenciar torneios.', jsonb_build_object('url', '/go-pro'));
    ELSIF TG_OP = 'UPDATE' AND OLD.is_active = true AND (NEW.is_active = false OR NEW.expires_at <= now()) THEN
      INSERT INTO public.notifications (user_id, type, title, message, data)
      VALUES (NEW.user_id, 'pro_status', 'Assinatura Pro expirada', 'Sua assinatura expirou. Renove para continuar organizando torneios.', jsonb_build_object('url', '/go-pro'));
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS notify_pro_subscription_status ON public.user_subscriptions;
CREATE TRIGGER notify_pro_subscription_status
AFTER INSERT OR UPDATE OF is_active, expires_at ON public.user_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.notify_pro_subscription_status();
