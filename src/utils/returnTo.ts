/** Destino pós-login seguro: só caminhos internos ("/x"), nunca "//host" ou URLs. */
export const safeInternalPath = (value: unknown): string | null => {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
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
