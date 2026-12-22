import type { BrandView } from "@/lib/data/types";

export type Folder = { kind: string; brands: BrandView[] };

/** Liked brands, one folder per kind, biggest folder first. */
export function toFolders(liked: BrandView[]): Folder[] {
  const map = new Map<string, BrandView[]>();
  for (const b of liked) {
    const kind = b.category ?? "Other";
    map.set(kind, [...(map.get(kind) ?? []), b]);
  }
  return [...map].map(([kind, brands]) => ({ kind, brands })).sort((a, b) => b.brands.length - a.brands.length || a.kind.localeCompare(b.kind));
}
