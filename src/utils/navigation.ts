/** Old URLs that must keep working. Each target is the single new home for that feature. */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/store": "/go-pro",
  "/marketplace": "/go-pro",
  "/pro/store": "/go-pro",
  "/pro/duelcoins": "/wallet?tab=duelcoins",
  "/duelcoins": "/wallet?tab=duelcoins",
  "/buy-duelcoins": "/wallet?tab=buy",
  "/my-items": "/wallet?tab=items",
  "/my-orders": "/wallet?tab=orders",
  "/transfer-history": "/wallet?tab=history",
  "/weekly-tournaments": "/tournaments?mode=weekly",
  "/create-weekly-tournament": "/create-tournament",
  "/advanced": "/deck-builder?format=advanced",
  "/genesis": "/deck-builder?format=genesis",
  "/rush-duel": "/deck-builder?format=rush",
};

/** Keeps UTMs, `?plan=` and `returnTo` when moving a bookmarked legacy URL. */
export const resolveLegacyRedirect = (pathname: string, search: string): string | null => {
  const target = LEGACY_REDIRECTS[pathname];
  if (!target) return null;

  const [targetPath, targetQuery = ""] = target.split("?");
  const params = new URLSearchParams(targetQuery);
  new URLSearchParams(search).forEach((value, key) => {
    if (!params.has(key)) params.set(key, value);
  });

  const query = params.toString();
  return `${targetPath}${query ? `?${query}` : ""}`;
};

export type NavGroupId = "play" | "tournaments" | "deck" | "friends" | "shop";

/** Five user-approved tabs keep the core journey visible; secondary destinations stay grouped. */
export const NAV_GROUPS: { id: NavGroupId; labelKey: string; items: { to: string; labelKey: string; defaultValue?: string }[] }[] = [
  {
    id: "play",
    labelKey: "nav.groupPlay",
    items: [
      { to: "/duels", labelKey: "nav.duels" },
      { to: "/party", labelKey: "nav.party" },
      { to: "/matchmaking", labelKey: "nav.matchmaking" },
    ],
  },
  {
    id: "tournaments",
    labelKey: "nav.tournaments",
    items: [
      { to: "/tournaments", labelKey: "nav.tournaments" },
      { to: "/my-tournaments", labelKey: "tournaments.myTournaments" },
      { to: "/create-tournament", labelKey: "tournaments.create" },
    ],
  },
  {
    id: "deck",
    labelKey: "nav.deckShort",
    items: [
      { to: "/deck-builder", labelKey: "nav.deckBuilder" },
      { to: "/profile-select", labelKey: "nav.profiles", defaultValue: "Perfis" },
    ],
  },
  {
    id: "friends",
    labelKey: "nav.friends",
    items: [
      { to: "/friends", labelKey: "nav.friends" },
      { to: "/ranking", labelKey: "nav.ranking" },
      { to: "/ranking?tab=battlepass", labelKey: "nav.battlePass", defaultValue: "Battle Pass" },
      { to: "/gallery", labelKey: "nav.gallery" },
      { to: "/news", labelKey: "nav.news" },
    ],
  },
  {
    id: "shop",
    labelKey: "nav.shop",
    items: [
      { to: "/wallet", labelKey: "nav.shop", defaultValue: "Shop" },
    ],
  },
];
