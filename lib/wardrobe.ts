import type { PieceView } from "@/lib/data/types";

/** Price per wear, or null without a price. Unworn pieces count as one wear (the purchase). */
export function costPerWear(price: number | null | undefined, wears: number | undefined) {
  if (price === null || price === undefined) return null;
  return price / Math.max(1, wears ?? 0);
}

export type WardrobeStats = {
  owned: number;
  wanted: number;
  spent: number;
  /** How many owned pieces have a price, so "spent" can say how complete it is. */
  priced: number;
  wears: number;
  avgCostPerWear: number | null;
  mostWorn: PieceView | null;
  /** Owned pieces never logged as worn: the closet audit. */
  unworn: PieceView[];
};

export function wardrobeStats(pieces: PieceView[]): WardrobeStats {
  const owned = pieces.filter((p) => p.status === "OWNED");
  const priced = owned.filter((p) => typeof p.price === "number");
  const spent = priced.reduce((s, p) => s + (p.price ?? 0), 0);
  const wornPriced = priced.reduce((s, p) => s + Math.max(1, p.wears ?? 0), 0);
  const mostWorn = [...owned].sort((a, b) => (b.wears ?? 0) - (a.wears ?? 0))[0];
  return {
    owned: owned.length,
    wanted: pieces.filter((p) => p.status === "WISHLIST").length,
    spent,
    priced: priced.length,
    wears: owned.reduce((s, p) => s + (p.wears ?? 0), 0),
    avgCostPerWear: priced.length ? spent / wornPriced : null,
    mostWorn: mostWorn && (mostWorn.wears ?? 0) > 0 ? mostWorn : null,
    unworn: owned.filter((p) => !p.wears),
  };
}
