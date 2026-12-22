import { describe, expect, it } from "vitest";
import { featuredKind, groupByKind, topLine } from "@/lib/rankings";

const it_ = (name: string, category: string | null, rating: number) => ({ brand: { id: name, name, slug: name.toLowerCase(), category }, rating });
const items = [
  it_("Acne", "Contemporary", 9.2),
  it_("APC", "Contemporary", 8.4),
  it_("Levis", "Denim", 9.9),
  it_("Lee", "Denim", 5),
  it_("Edwin", "Denim", 7),
  it_("Mystery", null, 6),
];

describe("rankings", () => {
  it("groups by kind, biggest list first, best brand first", () => {
    const g = groupByKind(items);
    expect(g.map(([k]) => k)).toEqual(["Denim", "Contemporary", "Other"]);
    expect(g[0][1].map((r) => r.brand.name)).toEqual(["Levis", "Edwin", "Lee"]);
  });
  it("features the biggest kind, or a named one (any case)", () => {
    expect(featuredKind(items)?.[0]).toBe("Denim");
    expect(featuredKind(items, "contemporary")?.[0]).toBe("Contemporary");
    expect(featuredKind(items, "nonsense")?.[0]).toBe("Denim");
    expect(featuredKind([])).toBeNull();
  });
  it("writes a top line", () => {
    expect(topLine(groupByKind(items)[0][1], 2)).toBe("1. Levis · 2. Edwin");
  });
});
