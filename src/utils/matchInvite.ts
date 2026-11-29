export type MatchInviteResolution =
  | { status: "missing" }
  | { status: "accepted"; duelId: string }
  | { status: "unavailable"; message: string };

const RETRY_MESSAGE = "Não foi possível entrar nessa partida. Tente novamente.";

/** Converts edge-function and network failures into a visible, retryable invite state. */
export const resolveMatchInvite = async (
  inviteId: string | undefined,
  accept: (id: string) => Promise<{
    data?: { duelId?: string | null; message?: string | null } | null;
    error?: { message?: string | null } | null;
  }>,
): Promise<MatchInviteResolution> => {
  if (!inviteId) return { status: "missing" };

  try {
    const { data, error } = await accept(inviteId);
    if (error) return { status: "unavailable", message: error.message || RETRY_MESSAGE };
    if (data?.duelId) return { status: "accepted", duelId: data.duelId };
    return { status: "unavailable", message: data?.message || "Esse convite não está mais disponível." };
  } catch {
    return { status: "unavailable", message: RETRY_MESSAGE };
  }
};
