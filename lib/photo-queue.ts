// What comes up on /admin/photos, and in what order. Pure, so it's tested.

export type QueueRow = {
  /** A piece's id, or dropKey() of a drop's. */
  id: string;
  name: string;
  category: string | null;
  /** Its page on the site. */
  href: string;
  /** Order within the brand's catalogue; null for pieces members added. */
  position: number | null;
  brand: { slug: string; name: string };
  /** The picture visitors see, if there is one. */
  photo: string | null;
  owned: boolean;
  wanted: boolean;
  brandLiked: boolean;
  /** Already has a private photo. */
  done: boolean;
};

export type QueuePiece = Pick<QueueRow, "id" | "name" | "category" | "href" | "brand" | "photo">;
export type QueueBrand = { slug: string; name: string; total: number; done: number };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en");
const turn = (r: QueueRow) => (dropOf(r.id) ? 0 : r.owned ? 1 : r.wanted ? 2 : r.brandLiked ? 3 : 4);

const DROP = "drop:";
/** Marks an id as a drop's, so pieces and drops can share one list. No piece id has a colon in it. */
export const dropKey = (dropId: string) => `${DROP}${dropId}`;
/** The drop id in a key from dropKey(), or null if it's a piece's. */
export const dropOf = (key: string) => (key.startsWith(DROP) ? key.slice(DROP.length) : null);

/**
 * What's still to do: upcoming drops, then pieces the admin owns, then wants, then from brands they like, then the rest. Brand by brand
 * within each, in catalogue order. Plus how far along every brand is.
 */
export function photoQueue(rows: QueueRow[]): { pieces: QueuePiece[]; brands: QueueBrand[] } {
  const brands = new Map<string, QueueBrand>();
  for (const { brand, done } of rows) {
    const b = brands.get(brand.slug) ?? { ...brand, total: 0, done: 0 };
    brands.set(brand.slug, { ...b, total: b.total + 1, done: b.done + Number(done) });
  }
  const pieces = rows
    .filter((r) => !r.done)
    .sort((a, b) => turn(a) - turn(b) || byName(a.brand, b.brand) || (a.position ?? Infinity) - (b.position ?? Infinity) || byName(a, b))
    .map(({ id, name, category, href, brand, photo }) => ({ id, name, category, href, brand, photo }));
  return { pieces, brands: [...brands.values()].sort(byName) };
}

/** An ordinary image search for a piece. */
export const imageSearchUrl = (piece: { name: string; brand: { name: string } }) =>
  `https://www.google.com/search?udm=2&q=${encodeURIComponent(`${piece.brand.name} ${piece.name}`)}`;
