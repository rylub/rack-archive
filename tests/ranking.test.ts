import { describe, expect, it } from "vitest";
import {
  answer, compareIndex, isDone, keyBetween, maxQuestions, needsRebalance, placeOf, scoreAll, sortRanked, startSearch,
  type Bucket, type Ranked,
} from "@/lib/ranking";

const r = (id: string, bucket: Bucket, key: number): Ranked => ({ id, bucket, key });

describe("scoring", () => {
  it("orders by bucket, then key", () => {
    const list = [r("c", 1, 0), r("a", 0, 5), r("b", 0, 1), r("d", 2, 0)];
    expect(sortRanked(list).map((x) => x.id)).toEqual(["b", "a", "c", "d"]);
  });
  it("spreads scores evenly inside each bucket's range", () => {
    const s = scoreAll([r("a", 0, 0), r("b", 0, 1)]);
    expect(s.get("a")).toBe(9.2); // 10 - 3.3 * 0.25
    expect(s.get("b")).toBe(7.5); // 10 - 3.3 * 0.75
  });
  it("never lets a lower bucket outscore a higher one", () => {
    const items = [r("l", 0, 0), r("f", 1, 0), r("n", 2, 0)];
    const s = scoreAll(items);
    expect(s.get("l")!).toBeGreaterThan(s.get("f")!);
    expect(s.get("f")!).toBeGreaterThan(s.get("n")!);
  });
  it("keeps every score between 0.1 and 10", () => {
    const many = Array.from({ length: 200 }, (_, i) => r(`x${i}`, (i % 3) as Bucket, i));
    for (const v of scoreAll(many).values()) {
      expect(v).toBeGreaterThanOrEqual(0.1);
      expect(v).toBeLessThanOrEqual(10);
    }
  });
  it("reports rank and list size", () => {
    expect(placeOf([r("a", 0, 0), r("b", 1, 0), r("c", 2, 0)], "b")).toEqual({ rank: 2, of: 3 });
    expect(placeOf([], "x")).toBeNull();
  });
});

describe("keys", () => {
  it("puts keys between neighbours, and at either end", () => {
    expect(keyBetween(1, 3)).toBe(2);
    expect(keyBetween(null, 4)).toBe(3);
    expect(keyBetween(4, null)).toBe(5);
    expect(keyBetween(null, null)).toBe(0);
  });
  it("flags keys that have run out of room", () => {
    expect(needsRebalance(1, 1 + 1e-9)).toBe(true);
    expect(needsRebalance(1, 2)).toBe(false);
    expect(needsRebalance(null, 2)).toBe(false);
  });
});

/** Play the game against a hidden "true" order and return where the new brand lands. */
function play(existing: number, truePosition: number, tieAt?: number) {
  let s = startSearch(existing);
  let questions = 0;
  while (!isDone(s)) {
    const i = compareIndex(s);
    questions++;
    s = answer(s, tieAt === i ? "tie" : truePosition <= i ? "better" : "worse");
  }
  return { position: s.lo, questions };
}

describe("comparison search", () => {
  it("asks nothing for an empty bucket", () => {
    expect(isDone(startSearch(0))).toBe(true);
    expect(maxQuestions(0)).toBe(0);
  });
  it("lands the brand exactly where the answers say, for every spot", () => {
    for (const n of [1, 2, 3, 5, 8, 13]) {
      for (let p = 0; p <= n; p++) expect(play(n, p).position).toBe(p);
    }
  });
  it("never asks more than log2 questions", () => {
    for (const n of [1, 2, 3, 7, 8, 20, 100]) {
      for (let p = 0; p <= n; p++) expect(play(n, p).questions).toBeLessThanOrEqual(maxQuestions(n));
    }
  });
  it("a tie slots the brand just below the one shown", () => {
    // 4 brands; first comparison is index 2. Tie there → goes to position 3.
    expect(play(4, 0, 2).position).toBe(3);
  });
});

import { planPlacement } from "@/lib/ranking";

describe("planPlacement", () => {
  const list = [r("a", 0, 0), r("b", 0, 1), r("c", 0, 2), r("x", 1, 0)];
  const place = (items: Ranked[], bucket: Bucket, before: string | null) => {
    const plan = planPlacement(items, bucket, before);
    if (!plan.ok) throw new Error("plan failed");
    return plan;
  };

  it("goes between two neighbours", () => {
    expect(place(list, 0, "b").key).toBe(0.5);
  });
  it("goes first or last in the bucket", () => {
    expect(place(list, 0, "a").key).toBe(-1);
    expect(place(list, 0, null).key).toBe(3);
  });
  it("starts an empty bucket at 0", () => {
    expect(place(list, 2, null).key).toBe(0);
  });
  it("rejects a neighbour that isn't in the bucket", () => {
    expect(planPlacement(list, 0, "x").ok).toBe(false);
    expect(planPlacement(list, 0, "nope").ok).toBe(false);
  });
  it("stays in order through 60 inserts into the same gap, renumbering when it must", () => {
    let items: Ranked[] = [r("first", 0, 0), r("last", 0, 1)];
    const expected = ["first", "last"];
    for (let i = 0; i < 60; i++) {
      const plan = place(items, 0, "last");
      items = items.map((x) => (plan.renumbered.has(x.id) ? { ...x, key: plan.renumbered.get(x.id)! } : x));
      items.push(r(`n${i}`, 0, plan.key));
      expected.splice(expected.length - 1, 0, `n${i}`); // always lands just before "last"
    }
    expect(sortRanked(items).map((x) => x.id)).toEqual(expected);
  });
});

import { scoreChanges } from "@/lib/ranking";

describe("scoreChanges", () => {
  const row = (id: string, bucket: Bucket, key: number, rating: number) => ({ ...r(id, bucket, key), rating });
  it("pushes existing brands down when a better one arrives", () => {
    // "apc" was alone at 8.4. "acne" (not yet stored, rating -1) takes the top spot.
    const changes = scoreChanges([row("acne", 0, -1, -1), row("apc", 0, 0, 8.4)], "acne");
    expect(changes.get("apc")).toBe(7.5);
    expect(changes.has("acne")).toBe(false);
  });
  it("returns only the scores that changed", () => {
    expect(scoreChanges([row("a", 0, 0, 9.2), row("b", 0, 1, 7.5)]).size).toBe(0);
  });
  it("moves everyone up when a brand is removed", () => {
    expect(scoreChanges([row("b", 0, 1, 7.5)]).get("b")).toBe(8.4);
  });
});
