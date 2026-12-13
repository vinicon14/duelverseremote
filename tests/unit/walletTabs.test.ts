import { describe, expect, it } from "vitest";
import { WALLET_TABS, LEGACY_WALLET_TABS, isWalletTab } from "@/pages/Wallet";

describe("WALLET_TABS", () => {
  it("mantém abas principais da carteira com Itens Digitais no lugar de Semanais", () => {
    expect(WALLET_TABS.map((t) => t.value)).toEqual(["duelcoins", "buy", "items", "orders", "digital"]);
    expect(WALLET_TABS.map((t) => t.labelKey)).toContain("wallet.digitalItems");
  });

  it("mantém o histórico acessível por URL sem aparecer na lista", () => {
    expect(LEGACY_WALLET_TABS.map((t) => t.value)).toEqual(["history"]);
    expect(isWalletTab("history")).toBe(true);
  });

  it("valida tabs por query string", () => {
    expect(isWalletTab("orders")).toBe(true);
    expect(isWalletTab("digital")).toBe(true);
    expect(isWalletTab("invalid")).toBe(false);
    expect(isWalletTab(null)).toBe(false);
  });
});
