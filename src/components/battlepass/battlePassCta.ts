export type BattlePassTab = "ranking" | "battlepass";

export const getBattlePassCta = (activeTab?: BattlePassTab) =>
  activeTab === "battlepass"
    ? { to: "/ranking", labelKey: "ranking.viewRanking", fallback: "Ver Ranking" }
    : { to: "/ranking?tab=battlepass", labelKey: "nav.battlePass", fallback: "Battle Pass" };