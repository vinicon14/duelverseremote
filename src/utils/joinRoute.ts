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

/** Reads private data only after login and turns network failures into a retryable state. */
export const resolveJoinDecision = async (i: {
  duelId?: string;
  isNative: boolean;
  isDiscord: boolean;
  getSession: () => Promise<boolean>;
  checkDuel: (duelId: string) => Promise<boolean>;
}): Promise<JoinDecision> => {
  if (!i.duelId) return "missing";
  if (i.isNative) return "enter";

  try {
    const hasSession = await i.getSession();
    if (!hasSession) {
      return decideJoinRoute({
        hasDuelId: true,
        hasSession: false,
        isNative: false,
        isDiscord: i.isDiscord,
        duelExists: null,
      });
    }

    const duelExists = await i.checkDuel(i.duelId);
    return decideJoinRoute({
      hasDuelId: true,
      hasSession: true,
      isNative: false,
      isDiscord: i.isDiscord,
      duelExists,
    });
  } catch {
    return "error";
  }
};
