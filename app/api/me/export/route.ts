import { db } from "@/lib/db";
import { photoUrl, privatePhotoUrl } from "@/lib/photo-url";
import { getViewer } from "@/lib/data/viewer";

/** Everything Rack Archive holds about the signed-in member, as a JSON download. */
export async function GET() {
  const user = await getViewer();
  if (!user) return Response.json({ error: "Sign in to export your data." }, { status: 401 });

  const data = await db.user.findUnique({
    where: { id: user.id },
    select: {
      username: true,
      email: true,
      displayName: true,
      bio: true,
      isPrivate: true,
      createdAt: true,
      collection: { select: { createdAt: true, brand: { select: { slug: true, name: true } } } },
      brandRatings: { select: { rating: true, review: true, createdAt: true, updatedAt: true, brand: { select: { slug: true, name: true } } } },
      wishlist: {
        select: {
          status: true,
          price: true,
          size: true,
          createdAt: true,
          piece: { select: { id: true, name: true, category: true, brand: { select: { slug: true, name: true } } } },
        },
      },
      pieceRatings: {
        select: { rating: true, quality: true, trueToSize: true, wouldBuyAgain: true, review: true, updatedAt: true, piece: { select: { id: true, name: true } } },
      },
      photos: { select: { path: true, status: true, createdAt: true, piece: { select: { id: true, name: true } } } },
      privatePhotos: { select: { id: true, sourceUrl: true, createdAt: true, dropId: true, piece: { select: { id: true, name: true } } } },
      wears: { select: { day: true, piece: { select: { id: true, name: true } } }, orderBy: { day: "asc" } },
      lists: { select: { title: true, note: true, createdAt: true, items: { orderBy: { position: "asc" }, select: { brand: { select: { slug: true, name: true } } } } } },
      following: { select: { createdAt: true, following: { select: { username: true } } } },
      followers: { select: { createdAt: true, follower: { select: { username: true } } } },
    },
  });

  const photos = data?.photos.map(({ path, ...p }) => ({ ...p, url: photoUrl(path) }));
  const privatePhotos = data?.privatePhotos.map(({ id, ...p }) => ({ ...p, sourceUrl: p.sourceUrl || null, url: privatePhotoUrl(id) }));
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), format: "rack-archive-export/1", ...data, photos, privatePhotos }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="rack-archive-${user.username}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
