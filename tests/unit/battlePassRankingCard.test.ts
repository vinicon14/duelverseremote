import { describe, expect, it } from "vitest";
import { getBattlePassCta } from "@/components/battlepass/battlePassCta";

describe("getBattlePassCta", () => {
  it("aponta para battle pass quando usuário está no ranking", () => {
    expect(getBattlePassCta("ranking")).toEqual({
      to: "/ranking?tab=battlepass",
      labelKey: "nav.battlePass",
      fallback: "Battle Pass",
    });
  });

  it("aponta para ranking quando usuário já está no battle pass", () => {
    expect(getBattlePassCta("battlepass")).toEqual({
      to: "/ranking",
      labelKey: "ranking.viewRanking",
      fallback: "Ver Ranking",
    });
  });
});