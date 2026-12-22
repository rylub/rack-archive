import { describe, expect, it } from "vitest";
import { rank, type SearchIndex } from "@/lib/search";

const index: SearchIndex = {
  brands: [
    { slug: "stussy", name: "Stüssy", category: "Streetwear", origin: "USA", profiled: true },
    { slug: "levis", name: "Levi's", category: "Denim", origin: "USA", profiled: true },
    { slug: "lee", name: "Lee", category: "Denim", origin: "USA", profiled: true },
  ],
  pieces: [
    { id: "p1", name: "501 Original Jeans", brand: "Levi's", category: "Denim" },
    { id: "p2", name: "8 Ball Tee", brand: "Stüssy", category: "T-shirts" },
  ],
};

describe("search rank", () => {
  it("ignores accents and case", () => {
    expect(rank(index, "STUSSY")[0]).toMatchObject({ kind: "brand", href: "/brands/stussy" });
  });
  it("ignores apostrophes, straight or curly", () => {
    for (const q of ["levis", "levi's", "levi’s"]) expect(rank(index, q)[0]).toMatchObject({ href: "/brands/levis" });
    expect(rank(index, "levis 501").map((r) => r.href)).toContain("/pieces/p1");
  });
  it("puts exact matches before prefixes", () => {
    expect(rank(index, "lee")[0].label).toBe("Lee");
  });
  it("offers kinds", () => {
    expect(rank(index, "den").some((r) => r.kind === "category" && r.label === "Denim")).toBe(true);
  });
  it("finds pieces by name or by brand + name", () => {
    expect(rank(index, "501").map((r) => r.href)).toContain("/pieces/p1");
    expect(rank(index, "levi's 501").map((r) => r.href)).toContain("/pieces/p1");
  });
  it("returns nothing for a blank query", () => expect(rank(index, "  ")).toEqual([]));
});
