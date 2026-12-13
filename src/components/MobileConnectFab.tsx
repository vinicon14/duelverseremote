import { Link, useLocation } from "react-router-dom";
import { Smartphone } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

/**
 * Mobile-only shortcut → "Conectar ao Computador".
 * Kept in document flow so it cannot cover chat or page actions.
 */
export const MobileConnectFab = () => {
  const isMobile = useIsMobile();
  const location = useLocation();
  if (!isMobile) return null;

  const hideOn = ["/phone-connect", "/phone-camera", "/auth", "/duel/"];
  if (hideOn.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <Link
      to="/phone-connect"
      aria-label="Conectar ao PC"
      title="Conectar ao PC"
      className="mx-4 my-4 flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border/60 bg-background/70 px-4 text-foreground/80 shadow-sm transition-colors hover:bg-background/90 hover:text-foreground"
    >
      <Smartphone className="h-4 w-4" />
      <span>Conectar ao PC</span>
    </Link>
  );
};

export default MobileConnectFab;
