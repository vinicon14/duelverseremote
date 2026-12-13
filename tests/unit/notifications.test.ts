import { describe, expect, it } from "vitest";
import { isActionableNotification, safeNotificationUrl } from "@/utils/notifications";

describe("notificações inteligentes", () => {
  it("aceita rodadas, resultados, Pro, convites e amizades", () => {
    for (const type of ["tournament_round", "tournament_report", "tournament_result", "subscription", "pro_status", "duel_invite", "friend_request"]) {
      expect(isActionableNotification(type)).toBe(true);
    }
  });

  it("silencia avisos genéricos que não exigem ação", () => {
    expect(isActionableNotification("global_chat")).toBe(false);
    expect(isActionableNotification("marketing")).toBe(false);
  });

  it("abre somente destinos internos", () => {
    expect(safeNotificationUrl("/tournaments/abc")).toBe("/tournaments/abc");
    expect(safeNotificationUrl("https://externo.example")).toBeNull();
    expect(safeNotificationUrl("//externo.example")).toBeNull();
  });
});
