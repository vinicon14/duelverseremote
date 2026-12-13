import { describe, expect, it } from "vitest";
import type { FieldState, GameCard } from "@/components/duel/DuelFieldBoard";
import {
  canUseZoneForCard,
  resolvePendulumSummon,
  moveFieldCard,
  movePileCard,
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

  it.each(["Fusion Monster", "Synchro Monster", "XYZ Monster", "Link Monster"])(
    "invoca %s sem sacrificar nenhum monstro",
    (type) => {
      const extra = card("Invocação livre", type);
      const original = state({ extraDeck: [extra] });
      const result = resolveExtraSummon(original, extra.instanceId, "extraMonster1", [], "defense");

      expect(result).not.toBe(original);
      expect(result.extraMonster1?.instanceId).toBe(extra.instanceId);
      expect(result.extraMonster1?.position).toBe(type === "Link Monster" ? "attack" : "defense");
      expect(result.extraDeck).toHaveLength(0);
      expect(result.graveyard).toHaveLength(0);
    },
  );

  it("permite sacrificar cinco monstros numa invocação do Extra Deck", () => {
    const materials = Array.from({ length: 5 }, (_, index) => card(`Matéria ${index + 1}`));
    const fusion = card("Fusão", "Fusion Monster");
    const original = state({
      monster1: materials[0],
      monster2: materials[1],
      monster3: materials[2],
      monster4: materials[3],
      monster5: materials[4],
      extraDeck: [fusion],
    });
    const result = resolveExtraSummon(
      original,
      fusion.instanceId,
      "monster1",
      materials.map((item) => item.instanceId),
      "attack",
    );

    expect(result.monster1?.instanceId).toBe(fusion.instanceId);
    expect(result.graveyard.map((item) => item.instanceId)).toEqual(materials.map((item) => item.instanceId));
    expect(result.extraDeck).toHaveLength(0);
  });

  it("não move cartas quando mais de cinco monstros são enviados como matéria", () => {
    const materials = Array.from({ length: 6 }, (_, index) => card(`Matéria ${index + 1}`));
    const link = card("Link", "Link Monster");
    const original = state({
      monster1: materials[0],
      monster2: materials[1],
      monster3: materials[2],
      monster4: materials[3],
      monster5: materials[4],
      extraMonster1: materials[5],
      extraDeck: [link],
    });

    expect(resolveExtraSummon(
      original,
      link.instanceId,
      "extraMonster2",
      materials.map((item) => item.instanceId),
      "attack",
    )).toBe(original);
  });

  it("aceita uma única matéria de Fusão e força Link em ataque", () => {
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

  it("não aceita magias ou armadilhas como sacrifício", () => {
    const spell = card("Magia", "Normal Spell");
    const fusion = card("Fusão", "Fusion Monster");
    const original = state({ spell1: spell, extraDeck: [fusion] });

    expect(resolveExtraSummon(original, fusion.instanceId, "monster1", [spell.instanceId], "attack")).toBe(original);
    expect(original.spell1).toBe(spell);
    expect(original.extraDeck).toEqual([fusion]);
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

describe("movimentação do cemitério e banimento", () => {
  for (const source of ["graveyard", "banished"] as const) {
    it(`${source}: devolve somente a carta escolhida à mão e revela seu rosto`, () => {
      const first = card("Primeira"), chosen = card("Escolhida", "Effect Monster", { isFaceDown: true });
      const original = state({ [source]: [first, chosen] });
      const result = movePileCard(original, source, chosen.instanceId, "hand");
      expect(result[source]).toEqual([first]);
      expect(result.hand).toHaveLength(1);
      expect(result.hand[0]).toMatchObject({ instanceId: chosen.instanceId, isFaceDown: false });
      expect(original[source]).toEqual([first, chosen]);
    });
    it(`${source}: permite escolher uma zona e a posição de defesa`, () => {
      const chosen = card("Escolhida");
      const result = movePileCard(state({ [source]: [chosen] }), source, chosen.instanceId, "monster3", { position: "defense" });
      expect(result[source]).toHaveLength(0);
      expect(result.monster3).toMatchObject({ instanceId: chosen.instanceId, position: "defense", isFaceDown: false });
    });
    it(`${source}: preserva cartas quando a zona está ocupada ou é incompatível`, () => {
      const chosen = card("Escolhida");
      const original = state({ [source]: [chosen], monster3: card("Ocupante") });
      expect(movePileCard(original, source, chosen.instanceId, "monster3")).toBe(original);
      expect(movePileCard(original, source, chosen.instanceId, "spell3")).toBe(original);
    });
    it(`${source}: movimentação repetida com identidade antiga não duplica cartas`, () => {
      const chosen = card("Escolhida");
      const first = movePileCard(state({ [source]: [chosen] }), source, chosen.instanceId, "hand");
      expect(movePileCard(first, source, chosen.instanceId, "hand")).toBe(first);
      expect(first.hand).toHaveLength(1);
    });
    it(`${source}: devolve ao topo ou ao fundo sem perder as outras cartas`, () => {
      const chosen = card("Escolhida"), existing = card("Deck");
      const original = state({ [source]: [chosen], deck: [existing] });
      expect(movePileCard(original, source, chosen.instanceId, "deck", { deckPosition: "top" }).deck).toEqual([
        expect.objectContaining({ instanceId: chosen.instanceId }), existing,
      ]);
      expect(movePileCard(original, source, chosen.instanceId, "deck", { deckPosition: "bottom" }).deck).toEqual([
        existing, expect.objectContaining({ instanceId: chosen.instanceId }),
      ]);
    });
  }
  it("enviar ao próprio cemitério não apaga a carta", () => {
    const chosen = card("Escolhida");
    const original = state({ graveyard: [chosen] });
    expect(movePileCard(original, "graveyard", chosen.instanceId, "graveyard")).toBe(original);
  });
  it("banir uma carta já banida virada para baixo altera somente sua visibilidade", () => {
    const chosen = card("Escolhida", "Effect Monster", { isFaceDown: false });
    const result = movePileCard(state({ banished: [chosen] }), "banished", chosen.instanceId, "banished", { faceDown: true });
    expect(result.banished).toHaveLength(1);
    expect(result.banished[0]).toMatchObject({ instanceId: chosen.instanceId, isFaceDown: true });
  });
  it("move entre cemitério e banimento sem duplicar", () => {
    const chosen = card("Escolhida");
    const banned = movePileCard(state({ graveyard: [chosen] }), "graveyard", chosen.instanceId, "banished");
    expect(banned.graveyard).toHaveLength(0);
    const result = movePileCard(banned, "banished", chosen.instanceId, "graveyard");
    expect(result.banished).toHaveLength(0);
    expect(result.graveyard).toHaveLength(1);
  });
  it("força monstros Link em ataque ao retornar do cemitério", () => {
    const chosen = card("Link", "Link Monster");
    expect(movePileCard(state({ graveyard: [chosen] }), "graveyard", chosen.instanceId, "monster1", { position: "defense" }).monster1?.position).toBe("attack");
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
