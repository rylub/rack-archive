import { describe, expect, it } from "vitest";
import { footprint } from "@/lib/footprint";

const b = (ecoScore: number | null, fastFashion = false) => ({ ecoScore, fastFashion });

describe("footprint", () => {
  it("is empty and encouraging with no pieces", () => {
    const f = footprint([]);
    expect(f.pieces).toBe(0);
    expect(f.avgEco).toBeNull();
    expect(f.headline).toMatch(/Add the pieces/);
  });
  it("averages the estimates and counts bands", () => {
    const f = footprint([b(5), b(4), b(3), b(2), b(1)]);
    expect(f.avgEco).toBe(3);
    expect(f.bands).toEqual({ good: 2, fair: 1, weak: 2 });
  });
  it("counts fast fashion as a share of all known pieces", () => {
    const f = footprint([b(2, true), b(2, true), b(4), b(4)]);
    expect(f.fastFashion).toBe(2);
    expect(f.headline).toContain("50% of it is fast fashion");
  });
  it("says so when there's no fast fashion", () => {
    expect(footprint([b(4), b(5)]).headline).toContain("no fast fashion");
  });
  it("skips pieces whose brand has no estimate, and unknown brands", () => {
    const f = footprint([b(null), null, b(4)]);
    expect(f.pieces).toBe(2);
    expect(f.assessed).toBe(1);
    expect(f.avgEco).toBe(4);
  });
});
