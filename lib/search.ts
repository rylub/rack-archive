// Ranking for the ⌘K palette: brands, kinds and pieces. Pure, so it's tested.

export type BrandEntry = { slug: string; name: string; category: string | null; origin: string | null; profiled: boolean };
export type PieceEntry = { id: string; name: string; brand: string; category: string | null };
export type SearchIndex = { brands: BrandEntry[]; pieces: PieceEntry[] };

export type SearchResult =
  | { kind: "brand"; href: string; label: string; meta: string }
  | { kind: "category"; href: string; label: string; meta: string }
  | { kind: "piece"; href: string; label: string; meta: string };

// Ignores accents, case and apostrophes: "stussy" finds "Stüssy", "levis" finds "Levi's".
export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f'\u2018\u2019]/g, "").toLowerCase();

/** 0 exact, 1 prefix, 2 word prefix, 3 contains, -1 no match. */
function score(text: string, q: string) {
  const t = fold(text);
  if (t === q) return 0;
  if (t.startsWith(q)) return 1;
  if (t.split(/[\s-]+/).some((w) => w.startsWith(q))) return 2;
  return t.includes(q) ? 3 : -1;
}

export function rank({ brands, pieces }: SearchIndex, query: string): SearchResult[] {
  const q = fold(query.trim());
  if (!q) return [];

  const kinds = [...new Set(brands.map((b) => b.category).filter((c): c is string => !!c))]
    .filter((c) => fold(c).startsWith(q))
    .map<SearchResult>((c) => ({
      kind: "category",
      href: `/brands?category=${encodeURIComponent(c)}`,
      label: c,
      meta: `${brands.filter((b) => b.category === c).length} brands`,
    }));

  const brandHits = brands
    .map((b) => ({ b, s: score(b.name, q) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || Number(b.b.profiled) - Number(a.b.profiled) || a.b.name.localeCompare(b.b.name))
    .slice(0, 6)
    .map<SearchResult>(({ b }) => ({
      kind: "brand",
      href: `/brands/${b.slug}`,
      label: b.name,
      meta: [b.category, b.origin].filter(Boolean).join(" · "),
    }));

  // Pieces match on their own name, or "brand name" together ("levis 501").
  const pieceHits = q.length < 2
    ? []
    : pieces
        .map((p) => {
          const own = score(p.name, q);
          const full = score(`${p.brand} ${p.name}`, q);
          const s = own >= 0 && full >= 0 ? Math.min(own, full) : Math.max(own, full);
          return { p, s };
        })
        .filter((x) => x.s >= 0)
        .sort((a, b) => a.s - b.s || a.p.name.localeCompare(b.p.name))
        .slice(0, 6)
        .map<SearchResult>(({ p }) => ({
          kind: "piece",
          href: `/pieces/${p.id}`,
          label: p.name,
          meta: [p.brand, p.category].filter(Boolean).join(" · "),
        }));

  return [...brandHits, ...kinds, ...pieceHits];
}
