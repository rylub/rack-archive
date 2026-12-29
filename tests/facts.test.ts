import { describe, expect, it } from "vitest";
import { FACT_SOURCES } from "@/lib/data/fact-sources";
import { FACTS, FAST_FASHION, FAST_FASHION_CAP } from "@/lib/data/facts";

const claims = (id: string) => (FACT_SOURCES[id]?.sustainability ?? []).map((f) => f.claim);
const over = (max: number, ids: string[]) => ids.filter((id) => FACTS[id].eco > max);
const sourced = Object.keys(FACT_SOURCES);

describe("sustainability scores follow their own rules", () => {
  it("caps fast fashion", () => {
    expect(over(FAST_FASHION_CAP, [...FAST_FASHION])).toEqual([]);
  });

  it("gives at most 2 without a published supplier list", () => {
    const none = sourced.filter((id) => claims(id).some((c) => c.startsWith("Scored zero")));
    expect(none.length).toBeGreaterThan(0);
    expect(over(2, none)).toEqual([]);
  });

  it("gives 1 to a brand the index scored 0%", () => {
    const nothing = sourced.filter((id) => claims(id).some((c) => /cored 0% in/.test(c)));
    expect(nothing.length).toBeGreaterThan(0);
    expect(over(1, nothing)).toEqual([]);
  });

  it("treats brands that report as one group alike", () => {
    for (const group of [["nike", "jordan", "converse"], ["zara", "bershka", "pull-bear"], ["lee", "wrangler"], ["north-face", "vans"], ["celine", "dior", "lv"]]) {
      expect(new Set(group.map((id) => FACTS[id].eco)).size, group.join(", ")).toBe(1);
    }
  });
});
