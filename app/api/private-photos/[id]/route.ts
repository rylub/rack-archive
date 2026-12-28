import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { readPrivatePhoto } from "@/lib/photos";

const missing = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** A private photo, for the admin who saved it. Everyone else gets the same answer as for one that doesn't exist. */
export async function GET(_req: Request, { params }: RouteContext<"/api/private-photos/[id]">) {
  const { id } = await params;
  const admin = await getAdmin();
  if (!admin) return missing();
  const row = await db.privatePhoto.findFirst({ where: { id, userId: admin.id }, select: { path: true } });
  const file = row && (await readPrivatePhoto(row.path));
  if (!file) return missing();
  // no-store: shared caches must never hold it, and it shouldn't outlive signing out on a shared computer.
  return new Response(file, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" } });
}
