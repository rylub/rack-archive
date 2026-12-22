import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STOCK_PHOTOS } from "@/lib/data/stock-photos";

describe("openly licensed photos", () => {
  it("each has a file, a full credit and a licence that allows cropping and commercial use", () => {
    for (const [id, p] of Object.entries(STOCK_PHOTOS)) {
      expect(existsSync(`public/pieces/${id}.webp`), id).toBe(true);
      expect(p.title && p.by, id).toBeTruthy();
      expect(p.source, id).toMatch(/^https:\/\//);
      expect(p.licenseUrl, id).toMatch(/^https:\/\/creativecommons\.org\//);
      expect(p.license, id).toMatch(/^(CC0|Public domain|CC BY(-SA)? \d\.\d)/);
    }
  });

  it("has no uncredited files", () => {
    const files = readdirSync("public/pieces").filter((f) => f.endsWith(".webp"));
    expect(files.filter((f) => !(f.slice(0, -5) in STOCK_PHOTOS))).toEqual([]);
  });
});
