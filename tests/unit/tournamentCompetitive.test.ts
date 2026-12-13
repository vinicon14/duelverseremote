import { describe, expect, it } from "vitest";
import { resolvePlayerReports, validateOrganizerResult } from "../../supabase/functions/_shared/tournamentResults";

describe("resultados competitivos do Duelverse 2.0", () => {
  it("aceita vitória e derrota cruzadas", () => {
    expect(resolvePlayerReports("win", "loss")).toEqual({ kind: "win", winner: "player1" });
    expect(resolvePlayerReports("loss", "win")).toEqual({ kind: "win", winner: "player2" });
  });

  it("aceita derrota dupla sem vencedor", () => {
    expect(resolvePlayerReports("loss", "loss")).toEqual({ kind: "double_loss", winner: null });
  });

  it("bloqueia dupla vitória como conflito", () => {
    expect(resolvePlayerReports("win", "win")).toEqual({ kind: "conflict" });
  });

  it("organizador pode registrar somente os três desfechos permitidos", () => {
    expect(validateOrganizerResult("player1_win")).toBe(true);
    expect(validateOrganizerResult("player2_win")).toBe(true);
    expect(validateOrganizerResult("double_loss")).toBe(true);
    expect(validateOrganizerResult("draw")).toBe(false);
    expect(validateOrganizerResult("double_win")).toBe(false);
  });
});
