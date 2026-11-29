/** Pure helpers shared by tournament screens. No Supabase or navigation side effects. */

export const isReadyForCompletion = (tournament: any, matches: any[]) => {
  if (!tournament || !matches.length) return false;

  const currentRound = tournament.current_round;
  const totalRounds = tournament.total_rounds;

  if (currentRound !== totalRounds) return false;

  const finalRoundMatches = matches.filter((m) => m.round === currentRound);
  if (finalRoundMatches.length === 0) return false;

  return finalRoundMatches.every((m) => m.status === "completed");
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case "upcoming": return "bg-blue-500/20 text-blue-400";
    case "active": return "bg-green-500/20 text-green-400";
    case "completed": return "bg-gray-500/20 text-gray-400";
    default: return "bg-gray-500/20 text-gray-400";
  }
};

export const canGenerateNextRound = (tournament: any, matches: any[]) => {
  if (!tournament || !matches.length) return false;
  if (tournament.status !== "active") return false;
  const currentRound = tournament.current_round || 1;
  const totalRounds = tournament.total_rounds || 1;
  const isSwissTop4 = tournament.tournament_type === "swiss_top4";
  const lastRound = isSwissTop4 ? totalRounds + 2 : totalRounds;
  if (currentRound >= lastRound) return false;
  const currentRoundMatches = matches.filter((m) => m.round === currentRound);
  if (currentRoundMatches.length === 0) return false;
  const allCompleted = currentRoundMatches.every((m) => m.status === "completed");
  const hasNextAlready = matches.some((m) => m.round === currentRound + 1);
  return allCompleted && !hasNextAlready;
};

export interface RoundLabelContext {
  isSwissTop4: boolean;
  swissRounds: number;
  totalRounds: number;
}

export const getRoundLabel = (round: number, { isSwissTop4, swissRounds, totalRounds }: RoundLabelContext) => {
  if (isSwissTop4) {
    if (round === swissRounds + 2) return "🏆 Final (Top 4)";
    if (round === swissRounds + 1) return "Semifinais (Top 4)";
    return `Rodada Suíça ${round}`;
  }
  if (round === totalRounds) return "🏆 Final";
  if (round === totalRounds - 1) return "Semifinal";
  if (round === totalRounds - 2) return "Quartas de Final";
  return `Rodada ${round}`;
};
