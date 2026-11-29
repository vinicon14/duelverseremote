/** Destino pós-login seguro: só caminhos internos ("/x"), nunca "//host" ou URLs. */
export const safeInternalPath = (value: unknown): string | null => {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
};

/** Keeps the existing root OAuth callback and carries a safe post-login route through it. */
export const buildAuthRedirectUrl = (origin: string, returnTo: unknown): string => {
  const url = new URL("/", origin);
  const safeReturnTo = safeInternalPath(returnTo);
  if (safeReturnTo) url.searchParams.set("returnTo", safeReturnTo);
  return url.toString();
};

/** Discord returns to /auth, where the auth listener can resume the requested route. */
export const buildDiscordReturnPath = (returnTo: unknown): string => {
  const safeReturnTo = safeInternalPath(returnTo) || "/duels";
  return `/auth?returnTo=${encodeURIComponent(safeReturnTo)}`;
};

/** Ordem: state.returnTo → ?returnTo= → legado ?redirect=duels. */
export const resolveReturnTo = (state: unknown, search: string): string | null => {
  const fromState = safeInternalPath((state as { returnTo?: unknown } | null)?.returnTo);
  if (fromState) return fromState;
  const params = new URLSearchParams(search);
  const fromQuery = safeInternalPath(params.get("returnTo"));
  if (fromQuery) return fromQuery;
  return params.get("redirect") === "duels" ? "/duels" : null;
};
