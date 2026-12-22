// Taste match between two members, from the brands they like and how they score them (0–10).

export type Taste = { likes: Set<string>; ratings: Map<string, number> };
export type Match = { score: number; shared: number; agreeOn: string[] };

/** Needs at least this many brands in common before a percentage means anything. */
export const MIN_SHARED = 3;

/**
 * 0–100. Half from rating agreement on brands both have rated (a 9-point gap scores 0),
 * half from how much their liked brands overlap (Jaccard). If only one signal exists, it counts fully.
 * Null when they share fewer than MIN_SHARED brands.
 */
export function tasteMatch(a: Taste, b: Taste): Match | null {
  const bothRated = [...a.ratings.keys()].filter((id) => b.ratings.has(id));
  const bothLiked = [...a.likes].filter((id) => b.likes.has(id));
  const shared = new Set([...bothRated, ...bothLiked]);
  if (shared.size < MIN_SHARED) return null;

  const agreement = bothRated.length
    ? 1 - bothRated.reduce((s, id) => s + Math.abs(a.ratings.get(id)! - b.ratings.get(id)!), 0) / bothRated.length / 9
    : null;
  const union = new Set([...a.likes, ...b.likes]).size;
  // Likes only count when both members have liked something, or having no likes would read as "no overlap".
  const overlap = a.likes.size > 0 && b.likes.size > 0 && union ? bothLiked.length / union : null;

  const parts = [agreement, overlap].filter((x): x is number => x !== null);
  const score = Math.round((parts.reduce((s, x) => s + x, 0) / parts.length) * 100);
  // Brands they both rated well, or both like, best first.
  const agreeOn = [...shared]
    .filter((id) => (a.ratings.get(id) ?? 8) >= 7 && (b.ratings.get(id) ?? 8) >= 7)
    .sort((x, y) => (b.ratings.get(y) ?? 0) + (a.ratings.get(y) ?? 0) - ((b.ratings.get(x) ?? 0) + (a.ratings.get(x) ?? 0)));
  return { score: Math.max(0, Math.min(100, score)), shared: shared.size, agreeOn };
}

export type Neighbour = { id: string; taste: Taste };
export type Pick = { brandId: string; /** Higher = stronger recommendation. */ weight: number; /** How many similar members loved it. */ from: number };

/** Neighbours must match at least this well to be listened to. */
export const MIN_NEIGHBOUR_SCORE = 50;
/** A brand counts as "loved" at this score or higher (the Loved-it range starts at 6.7). */
const LOVED = 6.7;

/**
 * "Members with your taste love…": brands that members who match you well score highly, which you
 * haven't ranked or liked yet. Each neighbour votes with their match score times how much they loved it.
 */
export function neighbourPicks(me: Taste, neighbours: Neighbour[], limit = 8): Pick[] {
  const seen = new Set([...me.likes, ...me.ratings.keys()]);
  const votes = new Map<string, Pick>();
  for (const n of neighbours) {
    const m = tasteMatch(me, n.taste);
    if (!m || m.score < MIN_NEIGHBOUR_SCORE) continue;
    for (const [brandId, score] of n.taste.ratings) {
      if (score < LOVED || seen.has(brandId)) continue;
      const cur = votes.get(brandId) ?? { brandId, weight: 0, from: 0 };
      cur.weight += (m.score / 100) * (score / 10);
      cur.from += 1;
      votes.set(brandId, cur);
    }
  }
  return [...votes.values()].sort((a, b) => b.weight - a.weight || b.from - a.from || a.brandId.localeCompare(b.brandId)).slice(0, limit);
}
