import { describe, it, expect } from "vitest";
import { resolveReturnTo } from "@/utils/returnTo";
import { decideJoinRoute } from "@/utils/joinRoute";

describe("resolveReturnTo (login devolve à sala)", () => {
  it("usa ?returnTo= da URL (link /join e sessão expirada)", () => {
    expect(resolveReturnTo(null, "?returnTo=%2Fduel%2Fabc")).toBe("/duel/abc");
  });
  it("mantém query interna do destino", () => {
    expect(resolveReturnTo(null, "?returnTo=%2Fduel%2Fabc%3Frole%3Dspectate")).toBe("/duel/abc?role=spectate");
  });
  it("prefere state.returnTo (convite /m/)", () => {
    expect(resolveReturnTo({ returnTo: "/m/xyz" }, "?returnTo=/duels")).toBe("/m/xyz");
  });
  it("mantém o legado ?redirect=duels", () => {
    expect(resolveReturnTo(null, "?redirect=duels")).toBe("/duels");
  });
  it("recusa destino externo", () => {
    expect(resolveReturnTo(null, "?returnTo=https://evil.com")).toBeNull();
    expect(resolveReturnTo(null, "?returnTo=//evil.com")).toBeNull();
    expect(resolveReturnTo({ returnTo: "javascript:alert(1)" }, "")).toBeNull();
  });
});

describe("decideJoinRoute (/join/:duelId)", () => {
  it("visitante sem login vê opções de entrar, não 'sala não encontrada'", () => {
    expect(decideJoinRoute({ hasDuelId: true, hasSession: false, isNative: false, isDiscord: false, duelExists: null })).toBe("needs_auth");
  });
  it("visitante no Discord vê opções do Discord", () => {
    expect(decideJoinRoute({ hasDuelId: true, hasSession: false, isNative: false, isDiscord: true, duelExists: null })).toBe("discord");
  });
  it("logado com sala existente entra direto", () => {
    expect(decideJoinRoute({ hasDuelId: true, hasSession: true, isNative: false, isDiscord: false, duelExists: true })).toBe("enter");
  });
  it("logado com sala inexistente vê 'não encontrada'", () => {
    expect(decideJoinRoute({ hasDuelId: true, hasSession: true, isNative: false, isDiscord: false, duelExists: false })).toBe("missing");
  });
  it("falha de rede vira erro com nova tentativa", () => {
    expect(decideJoinRoute({ hasDuelId: true, hasSession: true, isNative: false, isDiscord: false, duelExists: "error" })).toBe("error");
  });
  it("app nativo entra direto mesmo sem sessão", () => {
    expect(decideJoinRoute({ hasDuelId: true, hasSession: false, isNative: true, isDiscord: false, duelExists: null })).toBe("enter");
  });
  it("sem id", () => {
    expect(decideJoinRoute({ hasDuelId: false, hasSession: true, isNative: false, isDiscord: false, duelExists: null })).toBe("missing");
  });
});
