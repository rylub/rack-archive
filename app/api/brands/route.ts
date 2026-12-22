import { getAllBrands } from "@/lib/data/queries";

export type BrandIndexEntry = {
  slug: string;
  name: string;
  category: string | null;
  origin: string | null;
  profiled: boolean;
};

/** Compact brand index for the search palette. Backed by the cached catalogue. */
export async function GET() {
  const brands = await getAllBrands();
  const index: BrandIndexEntry[] = brands.map((b) => ({
    slug: b.slug,
    name: b.name,
    category: b.category,
    origin: b.origin,
    profiled: !!b.description,
  }));
  return Response.json(index, { headers: { "Cache-Control": "public, max-age=300" } });
}
