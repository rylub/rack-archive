import { describe, expect, it } from "vitest";
import { costPerWear, wardrobeStats } from "@/lib/wardrobe";
import type { PieceView } from "@/lib/data/types";

const piece = (id: string, p: Partial<PieceView>): PieceView => ({
  id, name: id, category: null, status: "OWNED", brandSlug: "b", brandName: "B",
  rating: null, quality: null, fit: null, wouldBuyAgain: null, review: null, ...p,
});

describe("costPerWear", () => {
  it("divides price by wears", () => expect(costPerWear(300, 30)).toBe(10));
  it("treats an unworn piece as worn once", () => expect(costPerWear(120, 0)).toBe(120));
  it("is null without a price", () => expect(costPerWear(null, 5)).toBeNull());
});

describe("wardrobeStats", () => {
  const pieces = [
    piece("jacket", { price: 300, wears: 30 }),
    piece("boots", { price: 400, wears: 10 }),
    piece("tee", { wears: 50 }),
    piece("coat", { price: 500, wears: 0 }),
    piece("wish", { status: "WISHLIST" }),
  ];
  const s = wardrobeStats(pieces);

  it("counts owned and wanted", () => {
    expect([s.owned, s.wanted]).toEqual([4, 1]);
  });
  it("sums spend over priced pieces only", () => {
    expect([s.spent, s.priced]).toEqual([1200, 3]);
  });
  it("averages cost per wear across priced pieces", () => {
    expect(s.avgCostPerWear).toBeCloseTo(1200 / 41);
  });
  it("finds the most worn and the never worn", () => {
    expect(s.mostWorn?.id).toBe("tee");
    expect(s.unworn.map((p) => p.id)).toEqual(["coat"]);
  });
  it("has no most-worn piece when nothing is worn", () => {
    expect(wardrobeStats([piece("x", {})]).mostWorn).toBeNull();
  });
});
