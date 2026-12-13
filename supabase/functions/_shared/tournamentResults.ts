export type PlayerReport = "win" | "loss";

export type ResolvedPlayerReports =
  | { kind: "win"; winner: "player1" | "player2" }
  | { kind: "double_loss"; winner: null }
  | { kind: "conflict" };

export const resolvePlayerReports = (player1: PlayerReport, player2: PlayerReport): ResolvedPlayerReports => {
  if (player1 === "win" && player2 === "loss") return { kind: "win", winner: "player1" };
  if (player1 === "loss" && player2 === "win") return { kind: "win", winner: "player2" };
  if (player1 === "loss" && player2 === "loss") return { kind: "double_loss", winner: null };
  return { kind: "conflict" };
};

export const validateOrganizerResult = (result: string): result is "player1_win" | "player2_win" | "double_loss" =>
  ["player1_win", "player2_win", "double_loss"].includes(result);
