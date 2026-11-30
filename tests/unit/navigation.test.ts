import { describe, expect, it } from "vitest";
import { NAV_GROUPS, resolveLegacyRedirect } from "@/utils/navigation";

describe("rotas legadas", () => {
  it("leva /store ao marketplace com o filtro Oficial", () => {
    expect(resolveLegacyRedirect("/store", "")).toBe("/marketplace?source=official");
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

describe("menu em cinco grupos", () => {
  it("mantém os cinco grupos e todos os destinos antigos acessíveis", () => {
    expect(NAV_GROUPS.map((group) => group.id)).toEqual([
      "play",
      "tournaments",
      "deck",
      "shop",
      "community",
    ]);
    const destinations = NAV_GROUPS.flatMap((group) => group.items.map((item) => item.to));
    expect(destinations).toContain("/party");
    expect(destinations).toContain("/matchmaking");
    expect(destinations).toContain("/marketplace");
    expect(destinations).toContain("/wallet");
    expect(destinations).toContain("/ranking");
    expect(destinations).toContain("/ranking?tab=battlepass");
  });
});
