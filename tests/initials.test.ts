import { describe, expect, it } from "vitest";
import { initials } from "@/components/brands/plate";
import { ONBOARDING_BRANDS } from "@/lib/data/onboarding-brands";

describe("brand initials", () => {
  it("skips connecting words and accents", () => {
    expect(initials("Comme des Garçons")).toBe("CG");
    expect(initials("Stüssy")).toBe("S");
  });
  it("falls back to the name when no letters are left", () => expect(initials("3x1")).toBe("3x1"));
  it("gives every brand something to show", () => {
    expect(ONBOARDING_BRANDS.filter((b) => !initials(b.name)).map((b) => b.name)).toEqual([]);
  });
});
