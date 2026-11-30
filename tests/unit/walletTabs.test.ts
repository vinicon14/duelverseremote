import { describe, expect, it } from "vitest";
import { WALLET_TABS, isWalletTab } from "@/pages/Wallet";

describe("WALLET_TABS", () => {
  it("mantém abas principais da carteira", () => {
    expect(WALLET_TABS.map((t) => t.value)).toEqual(["duelcoins", "buy", "items", "orders", "history"]);
  });

  it("valida tabs por query string", () => {
    expect(isWalletTab("orders")).toBe(true);
    expect(isWalletTab("invalid")).toBe(false);
    expect(isWalletTab(null)).toBe(false);
  });
});
