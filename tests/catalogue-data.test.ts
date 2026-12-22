// Integrity of the seed data: every brand has facts, pieces and valid types.
import { describe, expect, it } from "vitest";
import { ONBOARDING_BRANDS, ONBOARDING_CATEGORIES } from "@/lib/data/onboarding-brands";
import { PROFILES } from "@/lib/data/profiles";
import { SEED_BRANDS } from "@/lib/data/seed";
import { FACTS, FAST_FASHION } from "@/lib/data/facts";
import { CATALOGUE } from "@/lib/data/catalogue";
import { PIECE_TYPES } from "@/lib/data/pieces";

const ids = new Set([...ONBOARDING_BRANDS.map((b) => b.id), ...SEED_BRANDS.map((b) => b.id)]);

describe("brand catalogue", () => {
  it("has unique ids and slugs", () => {
    expect(new Set(ONBOARDING_BRANDS.map((b) => b.id)).size).toBe(ONBOARDING_BRANDS.length);
    expect(new Set(ONBOARDING_BRANDS.map((b) => b.slug)).size).toBe(ONBOARDING_BRANDS.length);
  });

  it("puts every brand in a known kind", () => {
    for (const b of ONBOARDING_BRANDS) expect(ONBOARDING_CATEGORIES, b.id).toContain(b.category);
  });

  it("gives every brand a profile", () => {
    const profiled = new Set([...Object.keys(PROFILES), ...SEED_BRANDS.map((b) => b.id)]);
    for (const id of ids) expect(profiled.has(id), id).toBe(true);
  });
});

describe("brand facts", () => {
  it("covers every brand, and only real brands", () => {
    for (const id of ids) expect(FACTS[id], id).toBeDefined();
    for (const id of Object.keys(FACTS)) expect(ids.has(id), id).toBe(true);
  });

  it("scores sustainability 1 to 5 with a basis line", () => {
    for (const [id, f] of Object.entries(FACTS)) {
      expect(f.eco, id).toBeGreaterThanOrEqual(1);
      expect(f.eco, id).toBeLessThanOrEqual(5);
      expect(f.note.length, id).toBeGreaterThan(10);
      expect(f.madeIn.length, id).toBeGreaterThan(1);
    }
  });

  it("flags exactly the brands in the Fast fashion kind", () => {
    const kind = ONBOARDING_BRANDS.filter((b) => b.category === "Fast fashion").map((b) => b.id).sort();
    expect([...FAST_FASHION].sort()).toEqual(kind);
  });
});

describe("piece catalogue", () => {
  it("lists four pieces per brand, with valid types and no duplicates", () => {
    for (const id of ids) {
      const list = CATALOGUE[id];
      expect(list, id).toBeDefined();
      expect(list.length, id).toBeGreaterThanOrEqual(4);
      const names = list.map((e) => e.split("|")[0]);
      expect(new Set(names.map((n) => n.toLowerCase())).size, id).toBe(names.length);
      for (const e of list) {
        const [name, type] = e.split("|");
        expect(name.trim().length, `${id}: ${e}`).toBeGreaterThan(1);
        expect(PIECE_TYPES as readonly string[], `${id}: ${e}`).toContain(type);
      }
    }
  });

  it("only references real brands", () => {
    for (const id of Object.keys(CATALOGUE)) expect(ids.has(id), id).toBe(true);
  });
});
