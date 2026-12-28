import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { privatePhotoUrl } from "@/lib/photo-url";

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
  return Object.fromEntries(rows.map((r) => [r.pieceId, privatePhotoUrl(r.id)]));
});
