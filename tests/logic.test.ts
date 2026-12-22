import { describe, expect, it } from "vitest";
import { toFolders } from "@/lib/collection";
import { fitSummary } from "@/lib/fit";
import { ago, money } from "@/lib/format";
import type { BrandView, FitReport } from "@/lib/data/types";

const brand = (id: string, category: string | null): BrandView => ({
  id, slug: id, name: id, category, origin: null, priceRange: null, description: null, tags: [],
  rating: null, ratingCount: 0, followers: 0, fastFashion: false, madeIn: null, ecoScore: null, ecoNote: null,
});

describe("toFolders", () => {
  it("groups liked brands by kind, biggest folder first", () => {
    const f = toFolders([brand("a", "Denim"), brand("b", "Luxury"), brand("c", "Denim"), brand("d", null)]);
    expect(f.map((x) => [x.kind, x.brands.length])).toEqual([["Denim", 2], ["Luxury", 1], ["Other", 1]]);
  });
  it("returns no folders for no likes", () => {
    expect(toFolders([])).toEqual([]);
  });
});

const report = (p: Partial<FitReport>): FitReport => ({
  reports: 0, fit: { small: 0, tts: 0, large: 0 }, verdict: null, quality: null, buyAgain: null, ...p,
});

describe("fitSummary", () => {
  it("is null with no reports", () => {
    expect(fitSummary(report({}))).toBeNull();
  });
  it("states the verdict, quality and buy-again share", () => {
    const s = fitSummary(report({ reports: 3, fit: { small: 2, tts: 1, large: 0 }, verdict: "RUNS_SMALL", quality: 4.25, buyAgain: 2 / 3 }));
    expect(s).toBe("Runs small · quality 4.3/5 · 67% would buy again (3 owners)");
  });
  it("calls mixed reports mixed", () => {
    expect(fitSummary(report({ reports: 2, fit: { small: 1, tts: 0, large: 1 } }))).toBe("Mixed reports on fit (2 owners)");
  });
});

describe("format", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  it("ago gives minutes, hours, days, then a date", () => {
    expect(ago("2026-12-21T11:58:00Z", now)).toBe("2m");
    expect(ago("2026-12-21T09:00:00Z", now)).toBe("3h");
    expect(ago("2026-12-19T12:00:00Z", now)).toBe("2d");
    expect(ago("2026-11-01T12:00:00Z", now)).toBe("1 Nov");
  });
  it("money rounds big amounts and keeps cents on small ones", () => {
    expect(money(240)).toBe("$240");
    expect(money(2.5)).toBe("$2.50");
  });
});
