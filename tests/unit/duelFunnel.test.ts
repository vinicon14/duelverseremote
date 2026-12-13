import { describe, it, expect, vi } from "vitest";
import { buildAuthRedirectUrl, buildDiscordReturnPath, resolveReturnTo } from "@/utils/returnTo";
import { decideJoinRoute, resolveJoinDecision } from "@/utils/joinRoute";
import { resolveMatchInvite } from "@/utils/matchInvite";
import { createMobileNavItems, shouldShowMobileBottomNav } from "@/components/MobileBottomNav";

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

describe("retorno dos provedores OAuth", () => {
  it("preserva o destino no retorno do Google sem trocar a rota OAuth cadastrada", () => {
    const redirect = buildAuthRedirectUrl("https://duelverse.site", "/duel/abc?role=spectate");
    const url = new URL(redirect);

    expect(url.pathname).toBe("/");
    expect(resolveReturnTo(null, url.search)).toBe("/duel/abc?role=spectate");
  });

  it("preserva o destino do duelo no retorno do Discord", () => {
    const path = buildDiscordReturnPath("/duel/abc?role=spectate");
    const url = new URL(path, "https://duelverse.site");

    expect(url.pathname).toBe("/auth");
    expect(resolveReturnTo(null, url.search)).toBe("/duel/abc?role=spectate");
  });

  it("mantém o destino de duelos quando Discord não recebe retorno explícito", () => {
    expect(buildDiscordReturnPath(null)).toBe("/auth?returnTo=%2Fduels");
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

describe("resolveJoinDecision (/join/:duelId) falhas de rede", () => {
  it("não consulta a sala antes do login", async () => {
    const checkDuel = vi.fn();
    const decision = await resolveJoinDecision({
      duelId: "duel-1",
      isNative: false,
      isDiscord: false,
      getSession: async () => false,
      checkDuel,
    });

    expect(decision).toBe("needs_auth");
    expect(checkDuel).not.toHaveBeenCalled();
  });

  it("mostra opção de tentar novamente se a sessão falhar", async () => {
    const decision = await resolveJoinDecision({
      duelId: "duel-1",
      isNative: false,
      isDiscord: false,
      getSession: async () => { throw new Error("offline"); },
      checkDuel: async () => true,
    });

    expect(decision).toBe("error");
  });

  it("mostra opção de tentar novamente se a busca da sala falhar", async () => {
    const decision = await resolveJoinDecision({
      duelId: "duel-1",
      isNative: false,
      isDiscord: false,
      getSession: async () => true,
      checkDuel: async () => { throw new Error("offline"); },
    });

    expect(decision).toBe("error");
  });
});

describe("resolveMatchInvite (/m/:inviteId)", () => {
  it("retorna o duelo quando o convite é aceito", async () => {
    const result = await resolveMatchInvite("invite-1", async () => ({
      data: { duelId: "duel-1" },
      error: null,
    }));

    expect(result).toEqual({ status: "accepted", duelId: "duel-1" });
  });

  it("converte uma exceção de rede em estado recuperável", async () => {
    const result = await resolveMatchInvite("invite-1", async () => {
      throw new Error("offline");
    });

    expect(result).toEqual({
      status: "unavailable",
      message: "Não foi possível entrar nessa partida. Tente novamente.",
    });
  });

  it("mantém a mensagem do servidor quando o convite expirou", async () => {
    const result = await resolveMatchInvite("invite-1", async () => ({
      data: { message: "Esse convite expirou." },
      error: null,
    }));

    expect(result).toEqual({ status: "unavailable", message: "Esse convite expirou." });
  });
});

describe("navegação principal no celular", () => {
  it("mantém Duelos, Torneios, Deckbuild, Amigos e Shop como os cinco destinos principais", () => {
    const items = createMobileNavItems((key) => key);
    expect(items.map((item) => item.to)).toEqual([
      "/duels",
      "/tournaments",
      "/deck-builder",
      "/friends",
      "/go-pro",
    ]);
  });

  it("mostra a navegação no dashboard de quem está logado, não na landing pública", () => {
    expect(shouldShowMobileBottomNav("/", "user-1")).toBe(true);
    expect(shouldShowMobileBottomNav("/", null)).toBe(false);
  });

  it("mantém a barra visível na página Shop", () => {
    expect(shouldShowMobileBottomNav("/go-pro", "user-1")).toBe(true);
  });

  it("esconde a barra em salas com controles próprios", () => {
    expect(shouldShowMobileBottomNav("/duel/duel-1", "user-1")).toBe(false);
    expect(shouldShowMobileBottomNav("/party/room-1", "user-1")).toBe(false);
  });
});
