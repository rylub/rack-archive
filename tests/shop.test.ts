import { describe, expect, it } from "vitest";
import { shopLinks } from "@/lib/shop";

describe("shopLinks", () => {
  it("searches for the brand and piece together, encoded", () => {
    const links = shopLinks("Levi's", "501  Original Jeans");
    expect(links[0].url).toBe("https://www.google.com/search?tbm=shop&q=Levi's%20501%20Original%20Jeans");
    expect(links.find((l) => l.label === "Grailed")?.url).toContain("query=Levi's%20501%20Original%20Jeans");
  });
  it("offers one new and several used options", () => {
    const links = shopLinks("A.P.C.");
    expect(links.filter((l) => !l.used)).toHaveLength(1);
    expect(links.filter((l) => l.used).length).toBeGreaterThanOrEqual(2);
  });
  it("encodes characters that would break a URL", () => {
    expect(shopLinks("H&M")[0].url).toContain("q=H%26M");
  });
});
