// Year in review: pure summary of a member's year, so it can be tested without a database.

export type YearInput = {
  wears: { day: string; pieceId: string; piece: string; brand: string; kind: string | null }[];
  ratings: { brand: string; rating: number }[];
  likes: { brand: string; kind: string | null }[];
  newPieces: number;
};

export type YearSummary = {
  wears: number;
  daysLogged: number;
  topPieces: { pieceId: string; piece: string; brand: string; wears: number }[];
  topBrands: { brand: string; wears: number }[];
  topKind: string | null;
  ratings: number;
  avgRating: number | null;
  favourite: string | null;
  likes: number;
  newPieces: number;
  /** Month (0–11) with the most wears, or null. */
  busiestMonth: number | null;
};

function tally<T>(items: T[], key: (t: T) => string) {
  const m = new Map<string, { item: T; n: number }>();
  for (const t of items) {
    const k = key(t);
    const cur = m.get(k);
    if (cur) cur.n++;
    else m.set(k, { item: t, n: 1 });
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
}

export function summariseYear({ wears, ratings, likes, newPieces }: YearInput): YearSummary {
  const months = tally(wears, (w) => w.day.slice(5, 7));
  const kinds = tally([...wears.map((w) => w.kind), ...likes.map((l) => l.kind)].filter((k): k is string => !!k), (k) => k);
  const best = [...ratings].sort((a, b) => b.rating - a.rating)[0];
  return {
    wears: wears.length,
    daysLogged: new Set(wears.map((w) => w.day)).size,
    topPieces: tally(wears, (w) => w.pieceId)
      .slice(0, 5)
      .map(({ item, n }) => ({ pieceId: item.pieceId, piece: item.piece, brand: item.brand, wears: n })),
    topBrands: tally(wears, (w) => w.brand)
      .slice(0, 5)
      .map(({ item, n }) => ({ brand: item.brand, wears: n })),
    topKind: kinds[0]?.item ?? null,
    ratings: ratings.length,
    avgRating: ratings.length ? Math.round((ratings.reduce((s, r) => s + r.rating, 0) / ratings.length) * 10) / 10 : null,
    favourite: best?.brand ?? null,
    likes: likes.length,
    newPieces,
    busiestMonth: months[0] ? Number(months[0].item.day.slice(5, 7)) - 1 : null,
  };
}
