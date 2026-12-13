import { describe, expect, it } from "vitest";
import { isPlaymatItem, isSleeveItem } from "@/utils/digitalItems";

describe("classificação de itens digitais", () => {
  it("reconhece playmat pelos metadados ou pelo nome", () => {
    expect(isPlaymatItem({ name: " anything", metadata: { type: "playmat" } })).toBe(true);
    expect(isPlaymatItem({ name: "Playmat Mago Negro", metadata: null })).toBe(true);
    expect(isPlaymatItem({ name: "Tapete Duelverse", metadata: null })).toBe(true);
    expect(isPlaymatItem({ name: "Sleeve Duelverse", metadata: { type: "sleeve" } })).toBe(false);
  });

  it("reconhece sleeve pelos metadados ou pelo nome", () => {
    expect(isSleeveItem({ name: "anything", metadata: { type: "sleeve" } })).toBe(true);
    expect(isSleeveItem({ name: "Sleeve Kaiba", metadata: null })).toBe(true);
    expect(isSleeveItem({ name: "Manga Duelverse", metadata: null })).toBe(true);
    expect(isSleeveItem({ name: "Playmat Mago Negro", metadata: { type: "playmat" } })).toBe(false);
  });

  it("não quebra com produto vazio", () => {
    expect(isPlaymatItem(null)).toBe(false);
    expect(isSleeveItem(undefined)).toBe(false);
  });
});
