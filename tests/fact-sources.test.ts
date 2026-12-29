import { describe, expect, it } from "vitest";
import { FACTS } from "@/lib/data/facts";
import { FACT_SOURCES, sourceDate } from "@/lib/data/fact-sources";

const facts = Object.entries(FACT_SOURCES).flatMap(([id, b]) =>
  [b.madeIn, b.fastFashion, ...(b.sustainability ?? [])].filter((f) => !!f).map((f) => ({ id, ...f })),
);

/** "2025", "2025-08" or "2025-08-04", and a day that exists. */
const isDate = (d: string) =>
  /^\d{4}(-\d{2}(-\d{2})?)?$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

describe("sourced brand facts", () => {
  it("only covers brands we have", () => {
    expect(Object.keys(FACT_SOURCES).filter((id) => !FACTS[id])).toEqual([]);
  });

  it("has one to three facts under a score", () => {
    for (const [id, b] of Object.entries(FACT_SOURCES)) {
      if (b.sustainability) expect(b.sustainability.length, id).toBeGreaterThan(0);
      expect(b.sustainability?.length ?? 0, id).toBeLessThanOrEqual(3);
    }
  });

  it.each(facts)("$id: $claim", ({ claim, source }) => {
    expect(claim.length).toBeGreaterThan(30);
    expect(claim.length).toBeLessThanOrEqual(200);
    expect(new URL(source.url).protocol).toBe("https:");
    expect(source.publisher.trim()).not.toBe("");
    expect(source.title.trim()).not.toBe("");
    expect(source.date).toSatisfy(isDate);
    expect(source.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(source.checked).toSatisfy(isDate);
    // Neither is in the future, and a source can't be newer than the day it was read.
    expect(Date.parse(source.checked)).toBeLessThanOrEqual(Date.now());
    expect(Date.parse(source.date)).toBeLessThanOrEqual(Date.parse(source.checked));
  });

  // Read off the chart on page 21 of the report, where brands are only shown as logos.
  it.each([
    [71, "hm"], [51, "puma"], [47, "gucci"], [38, "asics"], [37, "adidas"], [36, "hermes"], [35, "zara bershka pull-bear"], [32, "mango"],
    [29, "new-balance"], [28, "north-face vans polo-ralph"], [27, "saint-laurent bottega balenciaga nike jordan converse"], [26, "levis"],
    [23, "uniqlo"], [21, "fendi"], [18, "zegna"], [15, "prada celine dior lv burberry versace primark"], [14, "asos"],
    [13, "valentino moncler lee wrangler shein"], [11, "jil-sander diesel boohoo"], [9, "brunello mizuno"], [0, "reebok fashion-nova"],
  ])("has the index score of %i% for %s", (score, ids) => {
    for (const id of ids.split(" ")) expect(FACT_SOURCES[id].sustainability![0].claim, id).toMatch(new RegExp(`cored ${score}% in a 2025 index`));
  });

  it("writes dates the way the page shows them", () => {
    expect([sourceDate("2025"), sourceDate("2026-11"), sourceDate("2025-08-04")]).toEqual(["2025", "Nov 2026", "Aug 2025"]);
  });
});
