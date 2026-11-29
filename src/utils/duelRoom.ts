export type PlayerKey = "player1" | "player2" | "player3" | "player4";

export const formatDuelTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};
