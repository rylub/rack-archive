// Ranking brands against each other, Beli-style.
// A member keeps one ordered list per kind (Denim, Streetwear…). They pick a bucket for a new brand,
// then answer "which do you prefer?" against brands already in that bucket; the answers place it.
// The 0–10 score is derived from position, so it only means something relative to their other picks.

export type Bucket = 0 | 1 | 2;

export const BUCKETS: { id: Bucket; label: string; hint: string; lo: number; hi: number }[] = [
  { id: 0, label: "Loved it", hint: "I'd happily buy it again", lo: 6.7, hi: 10 },
  { id: 1, label: "It was fine", hint: "Fine, but not special", lo: 3.4, hi: 6.7 },
  { id: 2, label: "Not for me", hint: "I wouldn't buy it again", lo: 0, hi: 3.4 },
];

/** A score at or above this is in the "Loved it" range. */
export const LOVED_FROM = BUCKETS[0].lo;

export const isBucket = (n: unknown): n is Bucket => n === 0 || n === 1 || n === 2;

export type Ranked = { id: string; bucket: Bucket; key: number };

/** Best first: by bucket, then by key (lower key = better), with id as a stable tiebreak. */
export function sortRanked<T extends Ranked>(items: T[]): T[] {
  return [...items].sort((a, b) => a.bucket - b.bucket || a.key - b.key || a.id.localeCompare(b.id));
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Score each item: spread evenly across its bucket's range, best at the top. Clamped to 0.1–10. */
export function scoreAll(items: Ranked[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const b of BUCKETS) {
    const inBucket = sortRanked(items.filter((i) => i.bucket === b.id));
    inBucket.forEach((item, i) => {
      const t = (i + 0.5) / inBucket.length;
      out.set(item.id, Math.min(10, Math.max(0.1, round1(b.hi - (b.hi - b.lo) * t))));
    });
  }
  return out;
}

/** 1-based place in the whole list, and the list's length. Null if the item isn't in it. */
export function placeOf(items: Ranked[], id: string): { rank: number; of: number } | null {
  const i = sortRanked(items).findIndex((x) => x.id === id);
  return i === -1 ? null : { rank: i + 1, of: items.length };
}

/** A sort key that puts an item between two neighbours. */
export function keyBetween(prev: number | null, next: number | null): number {
  if (prev === null && next === null) return 0;
  if (prev === null) return next! - 1;
  if (next === null) return prev + 1;
  return (prev + next) / 2;
}

/** Keys closer than this need renumbering before another insert. */
export const MIN_GAP = 1e-7;
export const needsRebalance = (prev: number | null, next: number | null) =>
  prev !== null && next !== null && next - prev < MIN_GAP;

// ── The comparison game: a binary search over the bucket's existing brands ──────────────────

/** Searching positions lo..hi (0 = best). The new brand ends up before others[lo] when done. */
export type Search = { lo: number; hi: number };

/** `count` = brands already in the bucket. */
export const startSearch = (count: number): Search => ({ lo: 0, hi: count });
export const isDone = (s: Search) => s.lo >= s.hi;
/** Index of the existing brand to compare against next. */
export const compareIndex = (s: Search) => Math.floor((s.lo + s.hi) / 2);
/** "better": new brand beats the one shown. "worse": it loses. "tie": too close to call, slot it just below. */
export function answer(s: Search, choice: "better" | "worse" | "tie"): Search {
  const mid = compareIndex(s);
  if (choice === "better") return { lo: s.lo, hi: mid };
  return { lo: mid + 1, hi: choice === "tie" ? mid + 1 : s.hi };
}
/** Most questions this bucket can ask: ceil(log2(count + 1)). */
export const maxQuestions = (count: number) => (count <= 0 ? 0 : Math.ceil(Math.log2(count + 1)));

// ── Placing a brand in a member's list ──────────────────────────────────────────────────────

export type Plan =
  | { ok: false }
  | {
      ok: true;
      /** Sort key for the new brand. */
      key: number;
      /** Neighbours whose keys changed because the bucket had to be renumbered (brand id → new key). */
      renumbered: Map<string, number>;
    };

/**
 * Where does a new brand go? `others` = the member's other ranked brands in this kind. The brand is placed in
 * `bucket`, just before `beforeId` (null = at the end). Fails if `beforeId` isn't in that bucket.
 */
export function planPlacement(others: Ranked[], bucket: Bucket, beforeId: string | null): Plan {
  let inBucket = sortRanked(others.filter((r) => r.bucket === bucket));
  const at = beforeId === null ? inBucket.length : inBucket.findIndex((r) => r.id === beforeId);
  if (at === -1) return { ok: false };

  const renumbered = new Map<string, number>();
  if (needsRebalance(inBucket[at - 1]?.key ?? null, inBucket[at]?.key ?? null)) {
    inBucket = inBucket.map((r, i) => ({ ...r, key: i }));
    for (const r of inBucket) renumbered.set(r.id, r.key);
  }
  return { ok: true, key: keyBetween(inBucket[at - 1]?.key ?? null, inBucket[at]?.key ?? null), renumbered };
}

/**
 * Which stored scores are out of date? Scores are computed over the WHOLE list (a new brand pushes the
 * others down), then only the changed ones are returned. `skipId` = a row being written separately.
 */
export function scoreChanges(items: (Ranked & { rating: number })[], skipId?: string): Map<string, number> {
  const scores = scoreAll(items);
  const out = new Map<string, number>();
  for (const it of items) {
    const next = scores.get(it.id);
    if (it.id !== skipId && next !== undefined && next !== it.rating) out.set(it.id, next);
  }
  return out;
}
