import { describe, expect, it } from "vitest";
import { tasteMatch, type Taste } from "@/lib/taste";

const t = (likes: string[], ratings: [string, number][]): Taste => ({ likes: new Set(likes), ratings: new Map(ratings) });

describe("tasteMatch", () => {
  it("is null with too little in common", () => {
    expect(tasteMatch(t(["a", "b"], []), t(["a", "b"], []))).toBeNull();
  });
  it("is 100 for identical taste", () => {
    const x = t(["a", "b", "c"], [["a", 10], ["b", 8], ["c", 6]]);
    expect(tasteMatch(x, x)?.score).toBe(100);
  });
  it("drops when ratings disagree", () => {
    const a = t([], [["a", 10], ["b", 10], ["c", 10]]);
    const b = t([], [["a", 1], ["b", 1], ["c", 1]]);
    expect(tasteMatch(a, b)?.score).toBe(0);
  });
  it("blends rating agreement with like overlap", () => {
    const a = t(["a", "b", "c", "d"], [["a", 8], ["b", 8]]);
    const b = t(["a", "b", "c", "e"], [["a", 8], ["b", 6]]);
    // agreement 1 - 1/9 ≈ 0.889; overlap 3/5 = 0.6 → ≈ 74
    const m = tasteMatch(a, b)!;
    expect(m.score).toBe(74);
    expect(m.shared).toBe(3);
    expect(m.agreeOn[0]).toBe("a");
  });
  it("ignores likes when one member has none, so only rating agreement counts", () => {
    const a = t([], [["a", 8], ["b", 8], ["c", 8]]);
    const b = t(["a"], [["a", 8], ["b", 8], ["c", 8]]);
    expect(tasteMatch(a, b)?.score).toBe(100);
  });
});

import { neighbourPicks } from "@/lib/taste";

describe("neighbourPicks", () => {
  const me = t([], [["a", 9], ["b", 8], ["c", 7]]);
  const twin = { id: "twin", taste: t([], [["a", 9], ["b", 8], ["c", 7], ["x", 9], ["y", 8]]) };
  const stranger = { id: "stranger", taste: t([], [["a", 1], ["b", 1], ["c", 1], ["z", 10]]) };

  it("recommends what well-matched members love, and ignores poorly matched ones", () => {
    const picks = neighbourPicks(me, [twin, stranger]);
    expect(picks.map((p) => p.brandId)).toEqual(["x", "y"]);
  });
  it("never suggests a brand I've already ranked or liked", () => {
    const likesZ = t(["x"], [["a", 9], ["b", 8], ["c", 7]]);
    expect(neighbourPicks(likesZ, [twin]).map((p) => p.brandId)).toEqual(["y"]);
  });
  it("ignores brands the neighbour only liked a little", () => {
    const meh = { id: "m", taste: t([], [["a", 9], ["b", 8], ["c", 7], ["q", 5]]) };
    expect(neighbourPicks(me, [meh])).toEqual([]);
  });
  it("adds up votes: more neighbours who love it ranks it higher", () => {
    const twin2 = { id: "twin2", taste: t([], [["a", 9], ["b", 8], ["c", 7], ["y", 9]]) };
    const picks = neighbourPicks(me, [twin, twin2]);
    expect(picks[0]).toMatchObject({ brandId: "y", from: 2 });
  });
  it("returns nothing when nobody is similar enough", () => {
    expect(neighbourPicks(me, [stranger])).toEqual([]);
  });
});
