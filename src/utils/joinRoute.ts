export type JoinDecision = "enter" | "needs_auth" | "discord" | "missing" | "error";

/**
 * Visitantes sem login não podem ler live_duels (RLS só para autenticados),
 * então a existência da sala só é checada para quem tem sessão.
 */
export const decideJoinRoute = (i: {
  hasDuelId: boolean;
  hasSession: boolean;
  isNative: boolean;
  isDiscord: boolean;
  duelExists: boolean | "error" | null;
}): JoinDecision => {
  if (!i.hasDuelId) return "missing";
  if (i.isNative) return "enter";
  if (!i.hasSession) return i.isDiscord ? "discord" : "needs_auth";
  if (i.duelExists === "error") return "error";
  return i.duelExists ? "enter" : "missing";
};
