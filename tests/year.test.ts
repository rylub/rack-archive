import { describe, expect, it } from "vitest";
import { summariseYear } from "@/lib/year";

const w = (day: string, pieceId: string, brand: string, kind = "Denim") => ({ day, pieceId, piece: pieceId, brand, kind });

describe("summariseYear", () => {
  const s = summariseYear({
    wears: [
      w("2026-03-01", "jeans", "Levi's"),
      w("2026-03-02", "jeans", "Levi's"),
      w("2026-03-02", "boots", "Red Wing", "Workwear"),
      w("2026-07-10", "jeans", "Levi's"),
    ],
    ratings: [{ brand: "Levi's", rating: 4 }, { brand: "Red Wing", rating: 5 }],
    likes: [{ brand: "Levi's", kind: "Denim" }],
    newPieces: 2,
  });

  it("counts wears and distinct days", () => expect([s.wears, s.daysLogged]).toEqual([4, 3]));
  it("ranks most-worn pieces and brands", () => {
    expect(s.topPieces[0]).toEqual({ pieceId: "jeans", piece: "jeans", brand: "Levi's", wears: 3 });
    expect(s.topBrands.map((b) => b.brand)).toEqual(["Levi's", "Red Wing"]);
  });
  it("finds the top kind, busiest month and favourite", () => {
    expect(s.topKind).toBe("Denim");
    expect(s.busiestMonth).toBe(2);
    expect(s.favourite).toBe("Red Wing");
    expect(s.avgRating).toBe(4.5);
  });
  it("handles an empty year", () => {
    const e = summariseYear({ wears: [], ratings: [], likes: [], newPieces: 0 });
    expect([e.wears, e.topKind, e.busiestMonth, e.avgRating, e.favourite]).toEqual([0, null, null, null, null]);
  });
});
