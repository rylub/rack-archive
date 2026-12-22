// Group a member's ranked brands into one ordered list per kind. Shared by the collection page,
// public rankings page and the share image. Score order is rank order, so sorting by score is enough.

export type RankedBrand = { brand: { id: string; name: string; slug: string; category: string | null }; rating: number };

export function groupByKind<T extends RankedBrand>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const it of items) {
    const key = it.brand.category ?? "Other";
    groups.set(key, [...(groups.get(key) ?? []), it]);
  }
  return [...groups.entries()]
    .map(([kind, rows]) => [kind, [...rows].sort((a, b) => b.rating - a.rating || a.brand.name.localeCompare(b.brand.name))] as [string, T[]])
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
}

/** The kind with the most ranked brands (the one worth putting on a share card), or a named kind if given and present. */
export function featuredKind<T extends RankedBrand>(items: T[], wanted?: string | null): [string, T[]] | null {
  const groups = groupByKind(items);
  return (wanted ? groups.find(([k]) => k.toLowerCase() === wanted.toLowerCase()) : undefined) ?? groups[0] ?? null;
}

/** "1. A.P.C. · 2. Acne Studios · 3. AMI Paris" */
export const topLine = (rows: RankedBrand[], n = 3) =>
  rows
    .slice(0, n)
    .map((r, i) => `${i + 1}. ${r.brand.name}`)
    .join(" · ");
