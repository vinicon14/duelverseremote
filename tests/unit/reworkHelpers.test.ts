import { describe, expect, it } from "vitest";
import { formatDuelTime } from "@/utils/duelRoom";
import { selectMarketplaceProducts } from "@/utils/marketplace";
import { canGenerateNextRound, getRoundLabel, getStatusColor, isReadyForCompletion } from "@/utils/tournament";
import { buildRemoteSlots } from "@/utils/webrtcSlots";
import type { MarketplaceProduct } from "@/types/marketplace";

const product = (id: string, overrides: Partial<MarketplaceProduct> = {}): MarketplaceProduct => ({
  id,
  name: `Produto ${id}`,
  description: null,
  price_duelcoins: 10,
  image_url: null,
  category: "digital_item",
  product_type: "one_time",
  stock: null,
  is_active: true,
  seller_id: null,
  is_third_party_seller: false,
  is_approved: true,
  metadata: {},
  created_at: `${id}`,
  ...overrides,
});

describe("helpers extraídos do marketplace", () => {
  it("mantém apenas produtos oficiais aprovados quando a origem é oficial", () => {
    const official = product("1");
    const approvedThirdParty = product("2", { is_third_party_seller: true });
    const pendingThirdParty = product("3", { is_third_party_seller: true, is_approved: false });

    const result = selectMarketplaceProducts(
      [official],
      [approvedThirdParty, pendingThirdParty],
      { filter: "all", searchQuery: "", sortBy: "price_asc", origin: "official" },
    );

    expect(result.combinedProducts.map((item) => item.product.id)).toEqual(["1"]);
    expect(result.filteredThirdParty.map((item) => item.id)).toEqual(["2"]);
    expect(result.categories).toEqual(["all", "digital_item"]);
  });

  it("ordena por preço e filtra por busca", () => {
    const cheap = product("1", { name: "Barato", price_duelcoins: 5 });
    const expensive = product("2", { name: "Caro", price_duelcoins: 50 });

    const result = selectMarketplaceProducts(
      [expensive, cheap],
      [],
      { filter: "all", searchQuery: "bar", sortBy: "price_asc", origin: "all" },
    );

    expect(result.filteredProducts.map((item) => item.id)).toEqual(["1"]);
  });
});

describe("helpers extraídos de torneios", () => {
  const tournament = {
    status: "active",
    current_round: 2,
    total_rounds: 2,
    tournament_type: "single_elimination",
  };

  it("considera o torneio pronto só quando a última rodada está completa", () => {
    expect(isReadyForCompletion(tournament, [{ round: 2, status: "completed" }])).toBe(true);
    expect(isReadyForCompletion(tournament, [{ round: 2, status: "active" }])).toBe(false);
  });

  it("não gera próxima rodada quando ela já existe", () => {
    expect(canGenerateNextRound({ ...tournament, total_rounds: 3 }, [
      { round: 2, status: "completed" },
      { round: 3, status: "pending" },
    ])).toBe(false);
  });

  it("mantém os rótulos de rodada e as cores de status", () => {
    expect(getRoundLabel(2, { isSwissTop4: false, swissRounds: 2, totalRounds: 2 })).toBe("🏆 Final");
    expect(getRoundLabel(3, { isSwissTop4: true, swissRounds: 2, totalRounds: 2 })).toBe("Semifinais (Top 4)");
    expect(getRoundLabel(4, { isSwissTop4: true, swissRounds: 2, totalRounds: 2 })).toBe("🏆 Final (Top 4)");
    expect(getStatusColor("active")).toBe("bg-green-500/20 text-green-400");
  });
});

describe("helpers extraídos da sala de duelo", () => {
  it("formata o cronômetro com dois dígitos", () => {
    expect(formatDuelTime(65)).toBe("1:05");
  });

  it("reserva o painel do criador para espectadores e ignora streams de espectadores", () => {
    const liveStream = {
      getVideoTracks: () => [{ readyState: "live" }],
    } as unknown as MediaStream;
    const result = buildRemoteSlots({
      remotePeerIds: ["player2", "spectator", "creator"],
      spectatorPeerIds: ["spectator"],
      remoteStreams: new Map([
        ["player2", liveStream],
        ["spectator", liveStream],
        ["creator", liveStream],
      ]),
      playerIds: ["creator", "player2"],
      isSpectator: true,
      creatorId: "creator",
      totalSlots: 4,
    });

    expect(result.player1PeerIdForSpectator).toBe("creator");
    expect(result.remoteSlots).toEqual(["player2", null, null]);
  });
});
