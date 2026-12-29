import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { PUBLIC_PHOTO, getUpcomingDrops } from "@/lib/data/queries";
import { stockPhotoUrl } from "@/lib/data/stock-photos";
import { longDate } from "@/lib/format";
import { dropKey, photoQueue } from "@/lib/photo-queue";
import { photoUrl, privatePhotoUrl } from "@/lib/photo-url";

/**
 * The viewer's private photos as piece id → address, optionally for one brand. Null unless they're an admin.
 * Never call this from cached code: the answer belongs to one person.
 */
export const getPrivatePhotos = cache(async (brandId?: string): Promise<Record<string, string> | null> => {
  const admin = await getAdmin();
  if (!admin) return null;
  const rows = await db.privatePhoto.findMany({
    where: { userId: admin.id, ...(brandId && { piece: { brandId } }) },
    select: { id: true, pieceId: true },
  });
  return Object.fromEntries(rows.flatMap((r) => (r.pieceId ? [[r.pieceId, privatePhotoUrl(r.id)]] : [])));
});

/** The same for drops, as drop id → address. */
export const getPrivateDropPhotos = cache(async (): Promise<Record<string, string> | null> => {
  const admin = await getAdmin();
  if (!admin) return null;
  const rows = await db.privatePhoto.findMany({ where: { userId: admin.id, dropId: { not: null } }, select: { id: true, dropId: true } });
  return Object.fromEntries(rows.flatMap((r) => (r.dropId ? [[r.dropId, privatePhotoUrl(r.id)]] : [])));
});

/**
 * The upcoming drops and pieces the viewer has no private photo of yet, in the order to go through them. Null unless they're an admin.
 * Like the one above, never call this from cached code.
 */
export async function getPhotoQueue() {
  const admin = await getAdmin();
  if (!admin) return null;
  const mine = { userId: admin.id };
  const [drops, dropPhotos, rows] = await Promise.all([
    getUpcomingDrops(),
    getPrivateDropPhotos(),
    db.piece.findMany({
      where: { OR: [{ createdById: null }, { users: { some: {} } }] }, // the ones brand pages list
      select: {
        id: true,
        name: true,
        category: true,
        position: true,
        brand: { select: { slug: true, name: true, users: { where: mine, select: { userId: true } } } },
        users: { where: mine, select: { status: true } },
        photos: { where: PUBLIC_PHOTO, orderBy: { createdAt: "desc" }, take: 1, select: { path: true } },
        privatePhotos: { where: mine, select: { id: true } },
      },
    }),
  ]);
  const queue = photoQueue([
    ...drops.map((d) => ({
      id: dropKey(d.id),
      name: d.name,
      category: `Drop · ${longDate(d.date)}`,
      href: `/brands/${d.brandSlug}`,
      position: null,
      brand: { slug: d.brandSlug, name: d.brandName },
      photo: null,
      owned: false,
      wanted: false,
      brandLiked: false,
      done: !!dropPhotos?.[d.id],
    })),
    ...rows.map(({ brand, users, photos, privatePhotos, ...p }) => ({
      ...p,
      href: `/pieces/${p.id}`,
      brand: { slug: brand.slug, name: brand.name },
      photo: photos[0] ? photoUrl(photos[0].path) : stockPhotoUrl(p.id),
      owned: users[0]?.status === "OWNED",
      wanted: users[0]?.status === "WISHLIST",
      brandLiked: brand.users.length > 0,
      done: privatePhotos.length > 0,
    })),
  ]);
  return { ...queue, loadedAt: Date.now() };
}
