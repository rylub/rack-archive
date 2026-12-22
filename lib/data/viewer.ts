import "server-only";
import { connection } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { photoUrl } from "@/lib/photo-url";
import { isBucket, placeOf, LOVED_FROM, type Bucket } from "@/lib/ranking";
import { MIN_SHARED, neighbourPicks } from "@/lib/taste";
import type { BrandView, DropLabel, FeedItem, FollowState, MemberRef, Notices, PieceView, ViewerBrandState } from "@/lib/data/types";

// Per-member reads. Never cached: they depend on who is signed in.
// Each starts with connection() so Next treats it as request-time work (Clerk's
// auth() touches crypto before it reads headers, which prerendering rejects).

async function clerkUserId() {
  await connection();
  return (await auth()).userId;
}

/** The signed-in member's database row, or null. Does not create one. */
export async function getViewer() {
  const userId = await clerkUserId();
  if (!userId) return null;
  return db.user.findUnique({ where: { clerkId: userId } });
}

/** Public name for reviews: first name + last initial, e.g. "Ryan L." */
function publicName(cu: Awaited<ReturnType<typeof currentUser>>) {
  const first = cu?.firstName?.trim();
  const last = cu?.lastName?.trim();
  if (first) return last ? `${first} ${last[0]}.` : first;
  return cu?.username ?? "A member";
}

/** Returns the member's row, creating it from their Clerk profile on first write. */
export async function ensureViewer() {
  const userId = await clerkUserId();
  if (!userId) return null;

  const existing = await db.user.findUnique({ where: { clerkId: userId } });
  if (existing?.displayName) return existing;

  const cu = await currentUser();
  if (existing) {
    return db.user.update({ where: { id: existing.id }, data: { displayName: publicName(cu) } });
  }

  const email = cu?.primaryEmailAddress?.emailAddress ?? `${userId}@users.rack-archive.local`;
  // Usernames must be unique; fall back to a stable id-based handle.
  const username = cu?.username ?? `member_${userId.slice(-10).toLowerCase()}`;

  try {
    return await db.user.create({
      data: { clerkId: userId, email, username, displayName: publicName(cu), avatar: cu?.imageUrl ?? null },
    });
  } catch (e) {
    // A new member's first page sends several requests at once; another one may have just made the row.
    const made = await db.user.findUnique({ where: { clerkId: userId } });
    if (made) return made;
    throw e;
  }
}

export async function getViewerBrandState(brandId: string): Promise<ViewerBrandState> {
  const userId = await clerkUserId();
  if (!userId) return { signedIn: false, rating: null, rank: null, review: null, following: false };

  const [user, brand] = await Promise.all([
    db.user.findUnique({
      where: { clerkId: userId },
      select: { id: true, collection: { where: { brandId }, select: { brandId: true } } },
    }),
    db.brand.findUnique({ where: { id: brandId }, select: { category: true } }),
  ]);
  const following = (user?.collection.length ?? 0) > 0;
  if (!user || !brand) return { signedIn: true, rating: null, rank: null, review: null, following };

  const rows = await db.brandRating.findMany({
    where: { userId: user.id, brand: { category: brand.category } },
    select: { brandId: true, bucket: true, rankKey: true, rating: true, review: true },
  });
  const mine = rows.find((r) => r.brandId === brandId);
  const place = mine
    ? placeOf(
        rows.filter((r) => isBucket(r.bucket)).map((r) => ({ id: r.brandId, bucket: r.bucket as Bucket, key: r.rankKey })),
        brandId,
      )
    : null;
  return {
    signedIn: true,
    rating: mine?.rating ?? null,
    rank: place ? { place: place.rank, of: place.of, category: brand.category } : null,
    review: mine?.review ?? null,
    following,
  };
}

/** The member's archive: brands they follow plus the ratings they've given. */
export async function getViewerArchive(allBrands: BrandView[]) {
  // A member who signed up but hasn't acted yet has no row: create it rather than treat them as signed out.
  const user = await ensureViewer();
  if (!user) return null;

  const [follows, ratings] = await Promise.all([
    db.userBrand.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.brandRating.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
  ]);
  const byId = new Map(allBrands.map((b) => [b.id, b]));
  return {
    user,
    following: follows.map((f) => byId.get(f.brandId)).filter((b): b is BrandView => !!b),
    ratings: ratings
      .map((r) => ({ brand: byId.get(r.brandId), rating: r.rating, review: r.review }))
      .filter((r): r is { brand: BrandView; rating: number; review: string | null } => !!r.brand),
  };
}

export type Recommendation = { brand: BrandView; because: string };

/**
 * Houses the member doesn't keep yet, scored against what they keep and rate well
 * (category, shared codes, price tier). Brands they've rated poorly are left out.
 */
export async function getRecommendations(allBrands: BrandView[], limit = 4): Promise<Recommendation[] | null> {
  const user = await getViewer();
  if (!user) return null;

  const [follows, ratings] = await Promise.all([
    db.userBrand.findMany({ where: { userId: user.id }, select: { brandId: true } }),
    db.brandRating.findMany({ where: { userId: user.id }, select: { brandId: true, rating: true } }),
  ]);
  const byId = new Map(allBrands.map((b) => [b.id, b]));
  const kept = new Set(follows.map((f) => f.brandId));
  const rated = new Map(ratings.map((r) => [r.brandId, r.rating]));
  const liked = [...new Set([...kept, ...ratings.filter((r) => r.rating >= LOVED_FROM).map((r) => r.brandId)])]
    .map((id) => byId.get(id))
    .filter((b): b is BrandView => !!b);
  if (liked.length === 0) return [];

  const scored = allBrands
    .filter((b) => !kept.has(b.id) && !rated.has(b.id))
    .map((b) => {
      let best = { score: 0, source: liked[0] };
      let total = 0;
      for (const l of liked) {
        const s =
          (b.category && b.category === l.category ? 3 : 0) +
          b.tags.filter((t) => l.tags.includes(t)).length * 1.5 +
          (b.priceRange && b.priceRange === l.priceRange ? 1 : 0);
        total += s;
        if (s > best.score) best = { score: s, source: l };
      }
      // Fully profiled, well-rated houses make better first suggestions.
      total += (b.description ? 2 : 0) + (b.rating ?? 0) * 0.15;
      return { brand: b, total, best };
    })
    .filter((x) => x.best.score > 0)
    .sort((a, b) => b.total - a.total);

  // Spread the reasons: avoid four picks all "because you keep" the same house.
  const picks: Recommendation[] = [];
  const reasons = new Map<string, number>();
  for (const x of scored) {
    if (picks.length >= limit) break;
    const n = reasons.get(x.best.source.id) ?? 0;
    if (n >= 2) continue;
    reasons.set(x.best.source.id, n + 1);
    picks.push({ brand: x.brand, because: `Because you like ${x.best.source.name}` });
  }
  // Then fill any empty slots with the best of the rest (e.g. when they keep only one house).
  for (const x of scored) {
    if (picks.length >= limit) break;
    if (picks.some((p) => p.brand.id === x.brand.id)) continue;
    picks.push({ brand: x.brand, because: `Because you like ${x.best.source.name}` });
  }
  return picks;
}

/** The member's wardrobe, optionally just the pieces from one brand. Null when signed out. */
export async function getViewerPieces(brandId?: string): Promise<PieceView[] | null> {
  const user = await ensureViewer(); // a new member's first page isn't "signed out"
  if (!user) return null;

  const rows = await db.userPiece.findMany({
    where: { userId: user.id, ...(brandId && { piece: { brandId } }) },
    orderBy: { createdAt: "desc" },
    include: {
      piece: {
        include: {
          brand: { select: { slug: true, name: true } },
          ratings: { where: { userId: user.id } },
          wears: { where: { userId: user.id }, orderBy: { day: "desc" }, select: { day: true } },
          photos: { where: { userId: user.id }, select: { path: true, status: true } },
        },
      },
    },
  });
  const today = new Date().toISOString().slice(0, 10);
  return rows.map(({ piece, status, price, size }) => {
    const r = piece.ratings[0];
    const lastWorn = piece.wears[0]?.day.toISOString().slice(0, 10) ?? null;
    return {
      id: piece.id,
      name: piece.name,
      category: piece.category,
      status,
      brandSlug: piece.brand.slug,
      brandName: piece.brand.name,
      rating: r?.rating ?? null,
      quality: r?.quality ?? null,
      fit: r?.trueToSize ?? null,
      wouldBuyAgain: r?.wouldBuyAgain ?? null,
      review: r?.review ?? null,
      price,
      size,
      wears: piece.wears.length,
      lastWorn,
      woreToday: lastWorn === today,
      photo: piece.photos[0] ? { url: photoUrl(piece.photos[0].path), waiting: piece.photos[0].status === "PENDING" } : null,
    };
  });
}

/** Whether the viewer follows this member (or is them). */
export async function getFollowState(username: string): Promise<FollowState> {
  const viewer = await getViewer();
  if (!viewer) return { signedIn: !!(await clerkUserId()), self: false, following: false };
  if (viewer.username === username) return { signedIn: true, self: true, following: false };
  const target = await db.user.findUnique({ where: { username }, select: { id: true } });
  if (!target) return { signedIn: true, self: false, following: false };
  const f = await db.follow.findUnique({
    where: { followerId_followingId: { followerId: viewer.id, followingId: target.id } },
  });
  return { signedIn: true, self: false, following: !!f };
}

const ref = (u: { username: string; displayName: string | null }): MemberRef => ({
  username: u.username,
  name: u.displayName ?? "A member",
});

/**
 * Recent activity from members the viewer follows: verdicts, houses kept, pieces owned.
 * Null when signed out. Wishlists stay private, so they never appear.
 */
export async function getFeed(limit = 40): Promise<{ items: FeedItem[]; followingCount: number } | null> {
  const viewer = await ensureViewer();
  if (!viewer) return null;

  // Private members drop out of everyone's feed, followers included.
  const follows = await db.follow.findMany({
    where: { followerId: viewer.id, following: { isPrivate: false } },
    select: { followingId: true },
  });
  const ids = follows.map((f) => f.followingId);
  if (ids.length === 0) return { items: [], followingCount: 0 };

  const who = { select: { username: true, displayName: true } };
  const brand = { select: { slug: true, name: true } };
  const [ratings, kept, pieces, lists, wears] = await Promise.all([
    db.brandRating.findMany({
      where: { userId: { in: ids } },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: { user: who, brand },
    }),
    db.userBrand.findMany({
      where: { userId: { in: ids } },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { user: who, brand },
    }),
    db.userPiece.findMany({
      where: { userId: { in: ids }, status: "OWNED" },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: who,
        piece: { select: { name: true, brand, ratings: { select: { userId: true, rating: true } } } },
      },
    }),
    db.list.findMany({
      where: { userId: { in: ids }, items: { some: {} } },
      orderBy: { updatedAt: "desc" },
      take: limit,
      select: {
        id: true,
        title: true,
        updatedAt: true,
        user: who,
        _count: { select: { items: true } },
        items: { orderBy: { position: "asc" }, take: 3, select: { brand } },
      },
    }),
    db.wear.findMany({
      where: { userId: { in: ids } },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: { id: true, createdAt: true, user: who, piece: { select: { id: true, name: true, brand } } },
    }),
  ]);

  const items: FeedItem[] = [
    ...ratings.map((r) => ({
      kind: "verdict" as const,
      id: `v-${r.id}`,
      at: r.updatedAt.toISOString(),
      member: ref(r.user),
      brand: r.brand,
      rating: r.rating,
      review: r.review,
    })),
    ...kept.map((k) => ({
      kind: "kept" as const,
      id: `k-${k.userId}-${k.brandId}`,
      at: k.createdAt.toISOString(),
      member: ref(k.user),
      brand: k.brand,
    })),
    ...pieces.map((p) => ({
      kind: "piece" as const,
      id: `p-${p.userId}-${p.pieceId}`,
      at: p.createdAt.toISOString(),
      member: ref(p.user),
      brand: p.piece.brand,
      piece: p.piece.name,
      rating: p.piece.ratings.find((r) => r.userId === p.userId)?.rating ?? null,
    })),
    ...lists.map((l) => ({
      kind: "list" as const,
      id: `l-${l.id}`,
      at: l.updatedAt.toISOString(),
      member: ref(l.user),
      list: { id: l.id, title: l.title, count: l._count.items, brands: l.items.map((i) => i.brand) },
    })),
    ...wears.map((w) => ({
      kind: "wore" as const,
      id: `w-${w.id}`,
      at: w.createdAt.toISOString(),
      member: ref(w.user),
      brand: w.piece.brand,
      piece: { id: w.piece.id, name: w.piece.name },
    })),
  ];
  items.sort((a, b) => b.at.localeCompare(a.at));
  return { items: items.slice(0, limit), followingCount: ids.length };
}

/** Members worth following: the most written reviews, excluding the viewer and anyone they follow. */
export async function getSuggestedMembers(limit = 6) {
  const viewer = await getViewer();
  const exclude = viewer
    ? [viewer.id, ...(await db.follow.findMany({ where: { followerId: viewer.id } })).map((f) => f.followingId)]
    : [];
  const users = await db.user.findMany({
    where: { id: { notIn: exclude }, isPrivate: false, brandRatings: { some: {} } },
    select: {
      username: true,
      displayName: true,
      bio: true,
      _count: { select: { brandRatings: true, collection: true } },
    },
    orderBy: { brandRatings: { _count: "desc" } },
    take: limit,
  });
  return users.map((u) => ({ ...ref(u), bio: u.bio, verdicts: u._count.brandRatings, kept: u._count.collection }));
}

const UPCOMING_DAYS = 21;

/**
 * Notices for the viewer: new followers and new reviews of houses they keep, plus drops
 * coming up from those houses. Unread = newer than the last visit to /notices.
 */
export async function getNotices(): Promise<Notices | null> {
  const viewer = await ensureViewer();
  if (!viewer) return null;
  const seen = viewer.noticesSeenAt ?? viewer.createdAt;

  const kept = (await db.userBrand.findMany({ where: { userId: viewer.id }, select: { brandId: true } })).map(
    (k) => k.brandId
  );
  const now = new Date();
  const horizon = new Date(now.getTime() + UPCOMING_DAYS * 86_400_000);
  const who = { select: { username: true, displayName: true, isPrivate: true } };

  const [followers, reviews, drops] = await Promise.all([
    db.follow.findMany({
      where: { followingId: viewer.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { follower: who },
    }),
    kept.length
      ? db.brandRating.findMany({
          where: { brandId: { in: kept }, userId: { not: viewer.id }, review: { not: null } },
          orderBy: { updatedAt: "desc" },
          take: 30,
          include: { user: who, brand: { select: { slug: true, name: true } } },
        })
      : [],
    kept.length
      ? db.drop.findMany({
          where: { brandId: { in: kept }, date: { gte: now, lte: horizon } },
          orderBy: { date: "asc" },
          include: { brand: { select: { slug: true, name: true } } },
        })
      : [],
  ]);

  const person = (u: { username: string; displayName: string | null; isPrivate: boolean }) => ({
    name: u.displayName ?? "A member",
    username: u.isPrivate ? null : u.username,
  });

  const items: Notices["items"] = [
    ...followers.map((f) => ({
      kind: "follow" as const,
      id: `f-${f.followerId}`,
      at: f.createdAt.toISOString(),
      member: person(f.follower),
      unread: f.createdAt > seen,
    })),
    ...reviews
      .filter((r) => r.review?.trim())
      .map((r) => ({
        kind: "review" as const,
        id: `r-${r.id}`,
        at: r.updatedAt.toISOString(),
        member: person(r.user),
        brand: r.brand,
        rating: r.rating,
        review: r.review!.trim(),
        unread: r.updatedAt > seen,
      })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return {
    items,
    upcoming: drops.map((d) => ({
      id: d.id,
      brandSlug: d.brand.slug,
      brandName: d.brand.name,
      name: d.name,
      date: d.date.toISOString().slice(0, 10),
      type: (d.type.charAt(0) + d.type.slice(1).toLowerCase()) as DropLabel,
    })),
  };
}

/** Unread notice count for the navbar dot. Zero when signed out or never acted. */
export async function getUnreadNoticeCount(): Promise<number> {
  const viewer = await getViewer();
  if (!viewer) return 0;
  const since = viewer.noticesSeenAt ?? viewer.createdAt;
  const kept = (await db.userBrand.findMany({ where: { userId: viewer.id }, select: { brandId: true } })).map(
    (k) => k.brandId
  );
  const [follows, reviews] = await Promise.all([
    db.follow.count({ where: { followingId: viewer.id, createdAt: { gt: since } } }),
    kept.length
      ? db.brandRating.count({
          where: { brandId: { in: kept }, userId: { not: viewer.id }, review: { not: null }, updatedAt: { gt: since } },
        })
      : 0,
  ]);
  return follows + reviews;
}

export type ViewerList = { id: string; title: string; count: number; contains: boolean };

/** The member's own lists (newest first), and whether each already holds `brandId`. Null when signed out. */
export async function getViewerLists(brandId?: string): Promise<ViewerList[] | null> {
  const userId = await clerkUserId();
  if (!userId) return null;
  const lists = await db.list.findMany({
    where: { user: { clerkId: userId } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, items: { select: { brandId: true } } },
  });
  return lists.map((l) => ({
    id: l.id,
    title: l.title,
    count: l.items.length,
    contains: !!brandId && l.items.some((i) => i.brandId === brandId),
  }));
}

/** True when the signed-in member owns the list. */
export async function viewerOwnsList(listId: string): Promise<boolean> {
  const userId = await clerkUserId();
  if (!userId) return false;
  return (await db.list.count({ where: { id: listId, user: { clerkId: userId } } })) > 0;
}

export type ViewerStats = {
  username: string;
  name: string;
  liked: number;
  rated: number;
  avgRating: number | null;
  owned: number;
  wanted: number;
  lists: number;
  streak: import("@/lib/streak").Streak;
};

/** Counts for the member's stats row. Null when signed out (or no row yet). */
export async function getViewerStats(): Promise<ViewerStats | null> {
  const user = await getViewer();
  if (!user) return null;
  const since = new Date(Date.now() - 400 * 86_400_000);
  const [liked, ratings, owned, wanted, lists, wears] = await Promise.all([
    db.userBrand.count({ where: { userId: user.id } }),
    db.brandRating.aggregate({ where: { userId: user.id }, _count: { _all: true }, _avg: { rating: true } }),
    db.userPiece.count({ where: { userId: user.id, status: "OWNED" } }),
    db.userPiece.count({ where: { userId: user.id, status: "WISHLIST" } }),
    db.list.count({ where: { userId: user.id } }),
    db.wear.findMany({ where: { userId: user.id, day: { gte: since } }, select: { day: true }, distinct: ["day"] }),
  ]);
  const { streaks } = await import("@/lib/streak");
  return {
    username: user.username,
    name: user.displayName ?? "you",
    liked,
    rated: ratings._count._all,
    avgRating: ratings._avg.rating === null ? null : Math.round(ratings._avg.rating * 10) / 10,
    owned,
    wanted,
    lists,
    streak: streaks(wears.map((w) => w.day.toISOString().slice(0, 10))),
  };
}

/** The signed-in member's likes and ratings, for taste matching. Null when signed out. */
export async function getViewerTaste() {
  const user = await getViewer();
  if (!user) return null;
  const [likes, ratings] = await Promise.all([
    db.userBrand.findMany({ where: { userId: user.id }, select: { brandId: true } }),
    db.brandRating.findMany({ where: { userId: user.id }, select: { brandId: true, rating: true } }),
  ]);
  return {
    id: user.id,
    username: user.username,
    taste: { likes: new Set(likes.map((l) => l.brandId)), ratings: new Map(ratings.map((r) => [r.brandId, r.rating])) },
  };
}

export type TastePick = { brand: BrandView; from: number };

/**
 * "Members with your taste love…": see neighbourPicks. Null when signed out; empty when the member hasn't
 * ranked enough brands yet, or nobody similar has ranked anything new.
 */
export async function getTastePicks(allBrands: BrandView[], limit = 8): Promise<TastePick[] | null> {
  const me = await getViewerTaste();
  if (!me) return null;
  if (me.taste.ratings.size < MIN_SHARED) return [];

  const rows = await db.brandRating.findMany({
    where: { userId: { not: me.id }, user: { isPrivate: false } },
    select: { userId: true, brandId: true, rating: true },
    orderBy: { updatedAt: "desc" },
    take: 20000,
  });
  const byUser = new Map<string, Map<string, number>>();
  for (const r of rows) byUser.set(r.userId, (byUser.get(r.userId) ?? new Map()).set(r.brandId, r.rating));
  const ids = [...byUser.entries()].filter(([, m]) => m.size >= MIN_SHARED).map(([id]) => id);
  if (ids.length === 0) return [];

  const likeRows = await db.userBrand.findMany({ where: { userId: { in: ids } }, select: { userId: true, brandId: true } });
  const likesOf = new Map<string, Set<string>>();
  for (const l of likeRows) likesOf.set(l.userId, (likesOf.get(l.userId) ?? new Set()).add(l.brandId));

  const picks = neighbourPicks(
    me.taste,
    ids.map((id) => ({ id, taste: { likes: likesOf.get(id) ?? new Set<string>(), ratings: byUser.get(id)! } })),
    limit,
  );
  const byId = new Map(allBrands.map((b) => [b.id, b]));
  return picks.flatMap((p) => {
    const brand = byId.get(p.brandId);
    return brand ? [{ brand, from: p.from }] : [];
  });
}
