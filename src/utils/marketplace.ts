import type { MarketplaceProduct } from "@/types/marketplace";

export type MarketplaceOrigin = "all" | "official" | "third-party";

export interface SelectProductsOptions {
  filter: string;
  searchQuery: string;
  sortBy: string;
  origin: MarketplaceOrigin;
}

/** Single source for the marketplace grid: filters, sorts and merges both origins. */
export const selectMarketplaceProducts = (
  products: MarketplaceProduct[],
  thirdPartyProducts: MarketplaceProduct[],
  { filter, searchQuery, sortBy, origin }: SelectProductsOptions,
) => {
  const sortProducts = (a: any, b: any) => {
    if (sortBy === "price_asc") return a.price_duelcoins - b.price_duelcoins;
    if (sortBy === "price_desc") return b.price_duelcoins - a.price_duelcoins;
    if (sortBy === "name") return a.name.localeCompare(b.name);
    return String(b.created_at || "").localeCompare(String(a.created_at || ""));
  };

  const matches = (p: MarketplaceProduct) => {
    const matchesFilter = filter === "all" || p.category === filter;
    const matchesSearch = !searchQuery.trim() || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  };

  const filteredProducts = products.filter(matches).sort(sortProducts);
  const filteredThirdParty = thirdPartyProducts
    .filter((p) => matches(p) && p.is_approved)
    .sort(sortProducts);

  const combinedProducts = [
    ...filteredProducts.map((product) => ({ product, isThirdParty: false })),
    ...filteredThirdParty.map((product) => ({ product, isThirdParty: true })),
  ].filter((item) => origin === "all" || (origin === "official" ? !item.isThirdParty : item.isThirdParty));

  const categories = ["all", ...Array.from(new Set([...products, ...thirdPartyProducts].map((p) => p.category)))];

  return { filteredProducts, filteredThirdParty, combinedProducts, categories };
};
