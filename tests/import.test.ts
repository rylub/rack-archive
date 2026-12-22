import { describe, expect, it } from "vitest";
import { appendKeys, matchBrands, parseImport } from "@/lib/import";
import { scoreAll } from "@/lib/ranking";

const brands = [
  { id: "a", name: "A.P.C.", slug: "apc", category: "Contemporary" },
  { id: "b", name: "Acne Studios", slug: "acne-studios", category: "Contemporary" },
  { id: "c", name: "Levi's", slug: "levis", category: "Denim" },
  { id: "d", name: "Carhartt WIP", slug: "carhartt-wip", category: "Workwear" },
  { id: "e", name: "Carhartt", slug: "carhartt", category: "Workwear" },
  { id: "f", name: "Ralph Lauren", slug: "ralph-lauren", category: "Heritage" },
];

describe("parseImport", () => {
  it("strips numbering and bullets and keeps order", () => {
    expect(parseImport("1. A.P.C.\n2) Acne Studios\n- Levi's\n\n  * Carhartt").map((l) => l.raw)).toEqual(["A.P.C.", "Acne Studios", "Levi's", "Carhartt"]);
  });
  it("defaults to Loved and switches on headings", () => {
    const l = parseImport("APC\n# Fine\nLevi's\n## Not for me\nAcne Studios");
    expect(l.map((x) => x.bucket)).toEqual([0, 1, 2]);
  });
  it("does not treat a brand starting with a heading word as a heading", () => {
    expect(parseImport("Good American\nBest Made")).toHaveLength(2);
  });
});

describe("matchBrands", () => {
  it("matches names ignoring case, punctuation and accents", () => {
    const { matched, unmatched } = matchBrands(parseImport("apc\nLEVIS\nacne studios\nZzz"), brands);
    expect(matched.map((m) => m.brand.id)).toEqual(["a", "c", "b"]);
    expect(unmatched).toEqual(["Zzz"]);
  });
  it("prefers an exact match over a prefix match", () => {
    expect(matchBrands(parseImport("Carhartt"), brands).matched[0].brand.id).toBe("e");
  });
  it("accepts a unique prefix but not an ambiguous one", () => {
    expect(matchBrands(parseImport("Ralph"), brands).matched[0].brand.id).toBe("f");
    expect(matchBrands(parseImport("Car"), brands).unmatched).toEqual(["Car"]);
  });
  it("drops duplicates", () => {
    expect(matchBrands(parseImport("APC\nA.P.C."), brands).matched).toHaveLength(1);
  });
});

describe("appendKeys", () => {
  it("adds to the end of each group and keeps the given order", () => {
    const keys = appendKeys([{ id: "x", bucket: 0, key: 4 }], [
      { id: "n1", bucket: 0 },
      { id: "n2", bucket: 0 },
      { id: "n3", bucket: 1 },
    ]);
    expect(keys.get("n1")!).toBeGreaterThan(4);
    expect(keys.get("n2")!).toBeGreaterThan(keys.get("n1")!);
    expect(keys.get("n3")).toBe(0);
  });
  it("produces a strictly ordered list with scores that fall down the list", () => {
    const keys = appendKeys([], [1, 2, 3, 4].map((n) => ({ id: `n${n}`, bucket: 0 as const })));
    const scores = scoreAll([...keys].map(([id, key]) => ({ id, bucket: 0 as const, key })));
    expect(scores.get("n1")!).toBeGreaterThan(scores.get("n4")!);
  });
});
