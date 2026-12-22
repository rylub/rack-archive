import { describe, expect, it } from "vitest";
import { brandJsonLd, breadcrumbs, pieceJsonLd, serialize } from "@/lib/jsonld";

const base = "https://rack.example";

describe("structured data", () => {
  it("leaves out the rating when nobody has rated", () => {
    const d = brandJsonLd(base, { slug: "apc", name: "A.P.C.", description: null, rating: null, count: 0 });
    expect(d).not.toHaveProperty("aggregateRating");
    expect(d.url).toBe("https://rack.example/brands/apc");
  });
  it("scores brands out of 10", () => {
    const d = brandJsonLd(base, { slug: "apc", name: "A.P.C.", description: null, rating: 8.2, count: 30 });
    expect(d).toMatchObject({ aggregateRating: { ratingValue: 8.2, bestRating: 10, worstRating: 0 } });
  });
  it("includes member ratings on pieces", () => {
    const d = pieceJsonLd(base, { id: "p1", name: "501", category: "Denim", brand: "Levi's", rating: 4.2, count: 12 });
    expect(d.name).toBe("Levi's 501");
    expect(d).toMatchObject({ aggregateRating: { ratingValue: 4.2, ratingCount: 12, bestRating: 5 } });
  });
  it("numbers breadcrumbs from 1 with absolute URLs", () => {
    const d = breadcrumbs(base, [{ name: "Brands", path: "/brands" }, { name: "A.P.C.", path: "/brands/apc" }]);
    expect(d.itemListElement[1]).toEqual({ "@type": "ListItem", position: 2, name: "A.P.C.", item: `${base}/brands/apc` });
  });
  it("escapes script-closing text", () => {
    expect(serialize({ name: "</script><b>" })).not.toContain("</script>");
  });
});
