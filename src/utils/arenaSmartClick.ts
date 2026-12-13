import type { FieldState, FieldZoneType, GameCard } from "@/components/duel/DuelFieldBoard";

export const MONSTER_ZONES = ["monster1", "monster2", "monster3", "monster4", "monster5"] as const;
export const EXTRA_MONSTER_ZONES = ["extraMonster1", "extraMonster2"] as const;
export const SPELL_TRAP_ZONES = ["spell1", "spell2", "spell3", "spell4", "spell5"] as const;
export const MAX_EXTRA_SUMMON_MATERIALS = 5;
const EXTRA_SUMMON_MATERIAL_ZONES = [...MONSTER_ZONES, ...EXTRA_MONSTER_ZONES] as const;
export const SINGLE_FIELD_ZONES = [
  ...MONSTER_ZONES,
  ...EXTRA_MONSTER_ZONES,
  ...SPELL_TRAP_ZONES,
  "fieldSpell",
] as const;

export type SingleFieldZone = (typeof SINGLE_FIELD_ZONES)[number];
export type PileZone = "graveyard" | "banished" | "extraDeck" | "deck" | "sideDeck";
export type CardDestination = FieldZoneType | "hand";

const isSingleFieldZone = (zone: CardDestination): zone is SingleFieldZone =>
  (SINGLE_FIELD_ZONES as readonly string[]).includes(zone);

const normalized = (value?: string) => value?.toLowerCase() ?? "";
export const isSpell = (card: GameCard) => normalized(card.type).includes("spell") && !normalized(card.type).includes("trap");
export const isTrap = (card: GameCard) => normalized(card.type).includes("trap");
export const isMonster = (card: GameCard) => !isSpell(card) && !isTrap(card) && normalized(card.type).includes("monster");
export const isExtraDeckCard = (card: GameCard) => ["fusion", "synchro", "xyz", "link"].some((type) => normalized(card.type).includes(type));
export const isPendulum = (card: GameCard) => normalized(card.type).includes("pendulum");
export const isFieldSpell = (card: GameCard) =>
  normalized(card.type).includes("field") || normalized(card.race) === "field";

export const canUseZoneForCard = (card: GameCard, zone: FieldZoneType): boolean => {
  if (zone === "fieldSpell") return isSpell(card) && isFieldSpell(card);
  if ((MONSTER_ZONES as readonly string[]).includes(zone)) return isMonster(card);
  if ((EXTRA_MONSTER_ZONES as readonly string[]).includes(zone)) return isMonster(card) && isExtraDeckCard(card);
  if ((SPELL_TRAP_ZONES as readonly string[]).includes(zone)) return isSpell(card) || isTrap(card) || (isPendulum(card) && ["spell1", "spell5"].includes(zone));
  return ["graveyard", "banished", "extraDeck", "deck", "sideDeck"].includes(zone);
};

const withoutSourceZone = (card: GameCard): GameCard => {
  const clean = { ...card } as GameCard & { sourceZone?: string };
  delete clean.sourceZone;
  return clean;
};

const appendToPile = (state: FieldState, zone: PileZone, cards: GameCard[]) => {
  state[zone] = [...state[zone], ...cards];
};

/** Moves a field card without losing it. Overlays survive field-to-field moves only. */
export const moveFieldCard = (current: FieldState, source: SingleFieldZone, destination: CardDestination): FieldState => {
  const sourceCard = current[source];
  if (!sourceCard) return current;
  if (destination !== "hand" && !canUseZoneForCard(sourceCard, destination)) return current;
  if (isSingleFieldZone(destination) && current[destination]) return current;
  if (source === destination) return current;

  const next: FieldState = { ...current, [source]: null };
  if (isSingleFieldZone(destination)) {
    next[destination] = withoutSourceZone(sourceCard);
    return next;
  }

  const materials = sourceCard.attachedCards ?? [];
  const movedCard = { ...withoutSourceZone(sourceCard), attachedCards: undefined, isFaceDown: false };
  if (materials.length) next.graveyard = [...next.graveyard, ...materials];

  if (destination === "hand") next.hand = [...next.hand, movedCard];
  else if (destination === "graveyard" && isPendulum(movedCard)) next.extraDeck = [...next.extraDeck, movedCard];
  else appendToPile(next, destination, [movedCard]);
  return next;
};

/** Pendulum cards destroyed on the field go face-up to Extra Deck; other cards go to GY. */
export const sendFieldCardToGraveyard = (current: FieldState, source: SingleFieldZone): FieldState =>
  moveFieldCard(current, source, "graveyard");

/** Uses the live source identity, never a viewer index or stale dragged copy. */
export const movePileCard = (
  current: FieldState,
  source: PileZone | "hand",
  instanceId: string,
  destination: CardDestination,
  options: { faceDown?: boolean; position?: "attack" | "defense"; deckPosition?: "top" | "bottom" } = {},
): FieldState => {
  const card = current[source].find(item => item.instanceId === instanceId);
  if (!card) return current;
  if (source === destination && !(destination === "deck" && options.deckPosition)
    && (options.faceDown === undefined || options.faceDown === !!card.isFaceDown)) return current;
  if (isSingleFieldZone(destination) && (current[destination] || !canUseZoneForCard(card, destination))) return current;
  const next = { ...current, [source]: current[source].filter(item => item.instanceId !== instanceId) } as FieldState;
  const moved = {
    ...withoutSourceZone(card),
    isFaceDown: options.faceDown ?? false,
    position: normalized(card.type).includes("link") ? "attack" as const : options.position ?? "attack" as const,
    attachedCards: undefined,
  };
  if (isSingleFieldZone(destination)) next[destination] = moved;
  else if (destination === "deck" && options.deckPosition === "top") next.deck = [moved, ...next.deck];
  else next[destination] = [...next[destination], moved];
  return next;
};

const firstFreeRevivalZone = (card: GameCard, state: FieldState): SingleFieldZone | null => {
  if (isMonster(card)) {
    const main = MONSTER_ZONES.find((zone) => !state[zone]);
    if (main) return main;
    if (isExtraDeckCard(card)) return EXTRA_MONSTER_ZONES.find((zone) => !state[zone]) ?? null;
    return null;
  }
  if (isFieldSpell(card)) return state.fieldSpell ? null : "fieldSpell";
  if (isSpell(card) || isTrap(card)) return SPELL_TRAP_ZONES.find((zone) => !state[zone]) ?? null;
  return null;
};

export interface ArenaMoveResult {
  state: FieldState;
  moved: boolean;
  zone: SingleFieldZone | null;
}

/** Validates the destination before removing a pile card, preventing full-field card loss. */
export const reviveCardFromPile = (current: FieldState, source: PileZone, instanceId: string): ArenaMoveResult => {
  const index = current[source].findIndex((item) => item.instanceId === instanceId);
  if (index < 0) return { state: current, moved: false, zone: null };
  const sourceCard = current[source][index];
  const zone = firstFreeRevivalZone(sourceCard, current);
  if (!zone) return { state: current, moved: false, zone: null };

  const next = movePileCard(current, source, instanceId, zone);
  return { state: next, moved: true, zone };
};

/**
 * Resolves a manual Extra Deck summon atomically with zero to five field monsters.
 * Xyz materials attach; other materials leave the field. A destination occupied by
 * a selected material is valid.
 */
export const resolveExtraSummon = (
  current: FieldState,
  extraInstanceId: string,
  destination: SingleFieldZone,
  materialIds: string[],
  requestedPosition: "attack" | "defense",
): FieldState => {
  const extraCard = current.extraDeck.find((item) => item.instanceId === extraInstanceId);
  if (!extraCard || !isMonster(extraCard) || !isExtraDeckCard(extraCard)) return current;
  if (!(MONSTER_ZONES as readonly string[]).includes(destination) && !(EXTRA_MONSTER_ZONES as readonly string[]).includes(destination)) return current;

  const uniqueMaterialIds = [...new Set(materialIds)];
  if (uniqueMaterialIds.length > MAX_EXTRA_SUMMON_MATERIALS) return current;
  const materialZones = EXTRA_SUMMON_MATERIAL_ZONES.filter((zone) => {
    const item = current[zone];
    return item && isMonster(item) && uniqueMaterialIds.includes(item.instanceId);
  });
  if (materialZones.length !== uniqueMaterialIds.length) return current;
  if (current[destination] && !materialZones.some((zone) => zone === destination)) return current;

  const materials = materialZones.map((zone) => current[zone] as GameCard);
  const next = { ...current } as FieldState;
  materialZones.forEach((zone) => { next[zone] = null; });
  next.extraDeck = next.extraDeck.filter((item) => item.instanceId !== extraInstanceId);

  const detachedMaterials = materials.flatMap((item) => item.attachedCards ?? []);
  if (detachedMaterials.length) next.graveyard = [...next.graveyard, ...detachedMaterials];
  const cleanMaterials = materials.map((item) => ({ ...withoutSourceZone(item), attachedCards: undefined, isFaceDown: false }));

  if (normalized(extraCard.type).includes("xyz")) {
    next[destination] = {
      ...extraCard,
      isFaceDown: false,
      position: requestedPosition,
      attachedCards: cleanMaterials,
    };
  } else {
    const graveyardMaterials: GameCard[] = [];
    const faceUpExtraMaterials: GameCard[] = [];
    cleanMaterials.forEach((item) => (isPendulum(item) ? faceUpExtraMaterials : graveyardMaterials).push(item));
    next.graveyard = [...next.graveyard, ...graveyardMaterials];
    next.extraDeck = [...next.extraDeck, ...faceUpExtraMaterials];
    next[destination] = {
      ...extraCard,
      isFaceDown: false,
      position: normalized(extraCard.type).includes("link") ? "attack" : requestedPosition,
      attachedCards: undefined,
    };
  }
  return next;
};

/** Redacts every hidden identity field before state leaves the player's browser. */
export const toPublicCard = (card: GameCard, cardBackUrl: string): GameCard => {
  if (!card.isFaceDown) return { ...card };
  return {
    id: 0,
    name: "Face-down Card",
    type: "",
    desc: "",
    race: "",
    instanceId: card.instanceId,
    isFaceDown: true,
    position: card.position,
    attachedCards: card.attachedCards?.map((material) => toPublicCard(material, cardBackUrl)),
    card_images: [{ id: 0, image_url: cardBackUrl, image_url_small: cardBackUrl, image_url_cropped: cardBackUrl }],
  };
};

/** Manual simultaneous summon: validates every selection and free zone before moving any card. */
export const resolvePendulumSummon = (current: FieldState, instanceIds: string[]): FieldState => {
  const ids = [...new Set(instanceIds)];
  const cards = ids.map(id => current.hand.find(c => c.instanceId === id && isMonster(c))
    ?? current.extraDeck.find(c => c.instanceId === id && isPendulum(c) && c.isFaceDown === false));
  const zones = MONSTER_ZONES.filter(zone => !current[zone]);
  if (!ids.length || cards.some(c => !c) || zones.length < cards.length) return current;
  const next = { ...current, hand: current.hand.filter(c => !ids.includes(c.instanceId)), extraDeck: current.extraDeck.filter(c => !ids.includes(c.instanceId)) };
  cards.forEach((c, index) => { next[zones[index]] = { ...c!, isFaceDown: false, position: "attack" }; });
  return next;
};
