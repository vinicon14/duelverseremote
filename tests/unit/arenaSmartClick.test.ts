import { describe, expect, it } from "vitest";
import type { FieldState, GameCard } from "@/components/duel/DuelFieldBoard";
import {
  canUseZoneForCard,
  resolvePendulumSummon,
  moveFieldCard,
  resolveExtraSummon,
  reviveCardFromPile,
  sendFieldCardToGraveyard,
  toPublicCard,
} from "@/utils/arenaSmartClick";

let sequence = 0;
const card = (name: string, type = "Effect Monster", overrides: Partial<GameCard> = {}): GameCard => ({
  id: ++sequence,
  name,
  type,
  desc: `${name} secret effect`,
  race: "Warrior",
  atk: 1800,
  def: 1200,
  instanceId: `card-${sequence}`,
  card_images: [{ id: sequence, image_url: `${name}.jpg`, image_url_small: `${name}-small.jpg`, image_url_cropped: `${name}-crop.jpg` }],
  ...overrides,
});

const state = (overrides: Partial<FieldState> = {}): FieldState => ({
  monster1: null,
  monster2: null,
  monster3: null,
  monster4: null,
  monster5: null,
  spell1: null,
  spell2: null,
  spell3: null,
  spell4: null,
  spell5: null,
  extraMonster1: null,
  extraMonster2: null,
  fieldSpell: null,
  graveyard: [],
  banished: [],
  extraDeck: [],
  deck: [],
  sideDeck: [],
  hand: [],
  ...overrides,
});

describe("Smart Click e conservação de cartas", () => {
  it("não remove uma carta do cemitério quando todas as zonas estão ocupadas", () => {
    const revived = card("Renascido");
    const full = state({
      monster1: card("M1"), monster2: card("M2"), monster3: card("M3"), monster4: card("M4"), monster5: card("M5"),
      graveyard: [revived],
    });
    const result = reviveCardFromPile(full, "graveyard", revived.instanceId);
    expect(result.moved).toBe(false);
    expect(result.state).toBe(full);
    expect(result.state.graveyard).toEqual([revived]);
  });

  it("revive na primeira Zona de Monstro livre e remove somente depois de validar", () => {
    const revived = card("Renascido");
    const result = reviveCardFromPile(state({ graveyard: [revived] }), "graveyard", revived.instanceId);
    expect(result.moved).toBe(true);
    expect(result.zone).toBe("monster1");
    expect(result.state.monster1?.instanceId).toBe(revived.instanceId);
    expect(result.state.graveyard).toHaveLength(0);
  });

  it("preserva matérias Xyz numa movimentação entre zonas do campo", () => {
    const material = card("Matéria");
    const xyz = card("Xyz", "XYZ Monster", { attachedCards: [material] });
    const result = moveFieldCard(state({ monster1: xyz }), "monster1", "monster2");
    expect(result.monster1).toBeNull();
    expect(result.monster2?.attachedCards).toEqual([material]);
    expect(result.graveyard).toHaveLength(0);
  });

  it("desanexa matérias somente quando o Xyz sai do campo", () => {
    const material = card("Matéria");
    const xyz = card("Xyz", "XYZ Monster", { attachedCards: [material] });
    const result = moveFieldCard(state({ monster1: xyz }), "monster1", "hand");
    expect(result.hand[0].attachedCards).toBeUndefined();
    expect(result.graveyard).toEqual([material]);
  });

  it("acopla matérias escolhidas no campo numa invocação Xyz", () => {
    const first = card("Nível 4 A");
    const second = card("Nível 4 B");
    const xyz = card("Xyz", "XYZ Monster");
    const result = resolveExtraSummon(
      state({ monster1: first, monster2: second, extraDeck: [xyz] }),
      xyz.instanceId,
      "extraMonster1",
      [first.instanceId, second.instanceId],
      "attack",
    );
    expect(result.monster1).toBeNull();
    expect(result.monster2).toBeNull();
    expect(result.extraMonster1?.attachedCards?.map((item) => item.instanceId)).toEqual([first.instanceId, second.instanceId]);
    expect(result.graveyard).toHaveLength(0);
    expect(result.extraDeck).toHaveLength(0);
  });

  it("envia matérias de Fusão ao cemitério e força Link em ataque", () => {
    const material = card("Material");
    const link = card("Link", "Link Monster");
    const result = resolveExtraSummon(
      state({ monster1: material, extraDeck: [link] }),
      link.instanceId,
      "monster1",
      [material.instanceId],
      "defense",
    );
    expect(result.monster1?.instanceId).toBe(link.instanceId);
    expect(result.monster1?.position).toBe("attack");
    expect(result.graveyard.map((item) => item.instanceId)).toContain(material.instanceId);
  });

  it("oferece apenas zonas compatíveis com o tipo da carta", () => {
    expect(canUseZoneForCard(card("Magia", "Normal Spell"), "monster1")).toBe(false);
    expect(canUseZoneForCard(card("Monstro"), "spell1")).toBe(false);
    expect(canUseZoneForCard(card("Campo", "Field Spell", { race: "Field" }), "fieldSpell")).toBe(true);
  });

  it("move Pêndulo destruído para o Extra Deck virado para cima", () => {
    const pendulum = card("Pêndulo", "Pendulum Effect Monster", { isFaceDown: false });
    const result = sendFieldCardToGraveyard(state({ monster1: pendulum }), "monster1");
    expect(result.monster1).toBeNull();
    expect(result.graveyard).toHaveLength(0);
    expect(result.extraDeck[0]).toMatchObject({ instanceId: pendulum.instanceId, isFaceDown: false });
  });
});

describe("privacidade do estado público", () => {
  it("não expõe identidade, texto, atributos ou imagem de uma carta virada para baixo", () => {
    const hidden = card("Segredo", "Effect Monster", { isFaceDown: true });
    const publicCard = toPublicCard(hidden, "back.jpg");
    expect(publicCard.id).toBe(0);
    expect(publicCard.name).toBe("Face-down Card");
    expect(publicCard.desc).toBe("");
    expect(publicCard.type).toBe("");
    expect(publicCard.atk).toBeUndefined();
    expect(publicCard.def).toBeUndefined();
    expect(publicCard.card_images?.[0].image_url_small).toBe("back.jpg");
  });

  it("mantém os dados somente quando a carta está revelada", () => {
    const visible = card("Pública", "Normal Spell", { isFaceDown: false });
    expect(toPublicCard(visible, "back.jpg").name).toBe("Pública");
  });
});

describe("invocação Pêndulo", () => {
  it("permite escalas apenas nas extremidades", () => {
    const p = card("Escala", "Pendulum Effect Monster");
    expect(canUseZoneForCard(p, "spell1")).toBe(true);
    expect(canUseZoneForCard(p, "spell5")).toBe(true);
    expect(canUseZoneForCard(p, "spell3")).toBe(false);
  });
  it("invoca simultaneamente da mão e do Extra virado para cima", () => {
    const a = card("Mão");
    const b = card("Extra", "Pendulum Effect Monster", { isFaceDown: false });
    const result = resolvePendulumSummon(state({ hand: [a], extraDeck: [b] }), [a.instanceId, b.instanceId]);
    expect(result.monster1?.instanceId).toBe(a.instanceId);
    expect(result.monster2?.instanceId).toBe(b.instanceId);
    expect(result.hand).toHaveLength(0);
    expect(result.extraDeck).toHaveLength(0);
  });
  it("não remove nenhuma carta se faltarem zonas", () => {
    const a = card("A"), b = card("B");
    const full = state({ monster1: card("1"), monster2: card("2"), monster3: card("3"), monster4: card("4"), hand: [a, b] });
    expect(resolvePendulumSummon(full, [a.instanceId, b.instanceId])).toBe(full);
  });
});
