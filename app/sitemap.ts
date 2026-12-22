import type { MetadataRoute } from "next";
import { getAllBrands, getPieceIndex, getPublicLists } from "@/lib/data/queries";
import { siteUrl } from "@/lib/site";

const base = siteUrl;

/** Brand pages are the main way people find the site from search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [brands, lists, pieces] = await Promise.all([getAllBrands(), getPublicLists({ limit: 200 }), getPieceIndex()]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/brands`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/lists`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/drops`, changeFrequency: "weekly", priority: 0.5 },
    ...brands.map((b) => ({ url: `${base}/brands/${b.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${base}/compare`, changeFrequency: "monthly", priority: 0.3 },
    ...pieces.map((p) => ({ url: `${base}/pieces/${p.id}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...lists.map((l) => ({ url: `${base}/lists/${l.id}`, lastModified: l.updated, changeFrequency: "weekly" as const, priority: 0.4 })),
  ];
}
