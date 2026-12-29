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

  it("writes dates the way the page shows them", () => {
    expect([sourceDate("2025"), sourceDate("2026-11"), sourceDate("2025-08-04")]).toEqual(["2025", "Nov 2026", "Aug 2025"]);
  });
});
