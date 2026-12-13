/**
 * DuelVerse - Itens digitais da arena
 * Regra única para identificar playmats (fundo de campo) e sleeves (verso de carta)
 * a partir do nome ou dos metadados do produto.
 */
export interface DigitalItemProduct {
  name?: string | null;
  metadata?: Record<string, unknown> | null;
}

export const isPlaymatItem = (product?: DigitalItemProduct | null) => {
  const name = product?.name?.toLowerCase() || "";
  return product?.metadata?.type === "playmat" || name.includes("playmat") || name.includes("tapete");
};

export const isSleeveItem = (product?: DigitalItemProduct | null) => {
  const name = product?.name?.toLowerCase() || "";
  return product?.metadata?.type === "sleeve" || name.includes("manga") || name.includes("sleeve");
};
