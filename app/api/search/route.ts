import { getAllBrands, getPieceIndex } from "@/lib/data/queries";
import type { SearchIndex } from "@/lib/search";

/** Brand + piece index for the ⌘K palette. Backed by the cached catalogue. */
export async function GET() {
  const [brands, pieces] = await Promise.all([getAllBrands(), getPieceIndex()]);
  const index: SearchIndex = {
    brands: brands.map((b) => ({ slug: b.slug, name: b.name, category: b.category, origin: b.origin, profiled: !!b.description })),
    pieces,
  };
  return Response.json(index, { headers: { "Cache-Control": "public, max-age=300" } });
}
