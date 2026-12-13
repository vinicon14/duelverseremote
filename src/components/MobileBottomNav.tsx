/**
 * DuelVerse - Barra inferior de navegação no celular
 * Cinco destinos principais confirmados para a navegação da versão 2.0.
 */
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Swords, Layers, Trophy, Users, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";

type Translate = (key: string, fallback?: string) => string;

const HIDDEN_PREFIXES = [
  "/duel/", "/duel-room", "/duelroom", "/join-duel", "/join/", "/party/", "/auth", "/comece",
  "/phone-camera", "/phone-connect", "/arena", "/spectate",
];

const NAV_ITEMS = [
  { to: "/duels", icon: Swords, key: "nav.duels", fallback: "Duelos" },
  { to: "/tournaments", icon: Trophy, key: "nav.tournaments", fallback: "Torneios" },
  { to: "/deck-builder", icon: Layers, key: "nav.deckShort", fallback: "Deckbuild" },
  { to: "/friends", icon: Users, key: "nav.friends", fallback: "Amigos" },
  { to: "/wallet", icon: ShoppingBag, key: "nav.shop", fallback: "Shop" },
] as const;

/** Single source of truth for the five mobile destinations and their order. */
export const createMobileNavItems = (t: Translate) =>
  NAV_ITEMS.map(({ to, icon, key, fallback }) => ({ to, icon, label: to === "/deck-builder" ? "Deckbuild" : t(key, fallback) }));

/** The bar belongs to the logged-in dashboard, never to public landing or rooms with their own controls. */
export const shouldShowMobileBottomNav = (pathname: string, userId?: string | null) => {
  if (!userId) return false;
  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
  if (/^\/tournaments\/[^/]+\/lobby/.test(pathname)) return false;
  return true;
};

export function MobileBottomNav({ userId }: { userId?: string | null }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const visible = shouldShowMobileBottomNav(pathname, userId);

  useEffect(() => {
    document.body.classList.toggle("has-mobile-bottom-nav", visible);
    return () => document.body.classList.remove("has-mobile-bottom-nav");
  }, [visible]);

  if (!visible) return null;

  const items = createMobileNavItems(t as Translate);

  return (
    <nav
      aria-label={t("nav.mainMenu", "Menu principal")}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {items.map(({ to, icon: Icon, label }) => {
          const active = pathname === to || pathname.startsWith(to + "/");
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 h-14 text-[10px] font-medium ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-full px-1">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
