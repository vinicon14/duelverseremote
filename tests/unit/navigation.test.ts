import { describe, expect, it } from "vitest";
import { NAV_GROUPS, resolveLegacyRedirect } from "@/utils/navigation";

describe("rotas legadas", () => {
  it("leva as lojas antigas ao Pro, sem venda avulsa de cosméticos", () => {
    expect(resolveLegacyRedirect("/store", "")).toBe("/go-pro");
    expect(resolveLegacyRedirect("/marketplace", "?utm_source=mail")).toBe("/go-pro?utm_source=mail");
  });

  it("preserva UTMs e returnTo ao redirecionar", () => {
    expect(resolveLegacyRedirect("/weekly-tournaments", "?utm_source=mail&returnTo=%2Fduel%2Fabc")).toBe(
      "/tournaments?mode=weekly&utm_source=mail&returnTo=%2Fduel%2Fabc",
    );
  });

  it("leva a criação semanal antiga ao formulário de torneio", () => {
    expect(resolveLegacyRedirect("/create-weekly-tournament", "")).toBe("/create-tournament");
  });

  it("mantém o formato pedido na URL do deck", () => {
    expect(resolveLegacyRedirect("/rush-duel", "")).toBe("/deck-builder?format=rush");
  });

  it("não mexe em rotas atuais", () => {
    expect(resolveLegacyRedirect("/duels", "?utm_source=mail")).toBeNull();
  });
});

describe("menu principal em cinco abas", () => {
  it("usa Duelos, Torneios, Deckbuild, Amigos e Shop, nessa ordem", () => {
    expect(NAV_GROUPS.map((group) => group.id)).toEqual([
      "play",
      "tournaments",
      "deck",
      "friends",
      "shop",
    ]);
    const destinations = NAV_GROUPS.flatMap((group) => group.items.map((item) => item.to));
    expect(destinations).toContain("/party");
    expect(destinations).toContain("/matchmaking");
    expect(destinations).toContain("/my-tournaments");
    expect(destinations).toContain("/friends");
    expect(destinations).toContain("/ranking");
    expect(destinations).toContain("/ranking?tab=battlepass");
    expect(destinations).toContain("/go-pro");
    expect(destinations).not.toContain("/marketplace");
    expect(destinations).not.toContain("/store");
  });

  it("aponta a aba Shop para a página de planos PRO, ao lado de Amigos", () => {
    const shop = NAV_GROUPS.find((group) => group.id === "shop");
    expect(shop?.items.map((item) => item.to)).toEqual(["/go-pro"]);
    expect(shop?.labelKey).toBe("nav.shop");
  });
});
