// schema.org structured data, so search engines can show ratings and breadcrumbs.
// Only member ratings are included, never the sustainability estimates.

type Crumb = { name: string; path: string };
type Rated = { rating: number | null; count: number };

/** Brand scores run 0–10 (ranked); piece ratings are still 0.5–5 stars. */
const rating = ({ rating, count }: Rated, best: number, worst: number) =>
  rating !== null && count > 0
    ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating, ratingCount: count, bestRating: best, worstRating: worst } }
    : {};

export function breadcrumbs(base: string, crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${base}${c.path}` })),
  };
}

export function brandJsonLd(
  base: string,
  b: { slug: string; name: string; description: string | null; website?: string | null } & Rated,
) {
  return {
    "@context": "https://schema.org",
    "@type": "Brand",
    name: b.name,
    url: `${base}/brands/${b.slug}`,
    ...(b.description ? { description: b.description } : {}),
    ...(b.website ? { sameAs: [b.website] } : {}),
    ...rating(b, 10, 0),
  };
}

export function pieceJsonLd(base: string, p: { id: string; name: string; category: string | null; brand: string } & Rated) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.brand} ${p.name}`,
    url: `${base}/pieces/${p.id}`,
    brand: { "@type": "Brand", name: p.brand },
    ...(p.category ? { category: p.category } : {}),
    ...rating(p, 5, 0.5),
  };
}

/** Safe to drop into a <script>: stops "</script>" in a name from closing the tag. */
// "<" becomes the JSON escape (backslash u003c), which still parses to "<".
export const serialize = (data: unknown) => JSON.stringify(data).replace(/</g, String.fromCharCode(92) + "u003c");
