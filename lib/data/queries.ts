import "server-only";
import { tallySizes } from "@/lib/sizes";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { photoUrl } from "@/lib/photo-url";
import { FACTS, FAST_FASHION } from "@/lib/data/facts";
import { DROPS, byDate, isUpcoming } from "@/lib/data/drops";
import { STOCK_PHOTOS, stockPhotoUrl, type StockPhoto } from "@/lib/data/stock-photos";
import type { BrandView, CataloguePiece, DropView, FitLabel, FitReport, ListSummary, ListView, MemberProfile, PriceLabel, ReviewView } from "@/lib/data/types";

// Catalogue reads are shared by every visitor, so they're cached and tagged.
// Server actions call updateTag(...) after a write so members see their change at once.
export const TAGS = { brands: "brands" } as const;

/**
 * Prisma loads ratings and their authors in two steps. If a member deletes their account in between,
 * the rating arrives without its author, whatever the types say.
 */
const hasAuthor = (r: { user: unknown }) => !!r.user;

/** Photos everyone may see: approved, and not from a private member. */
export const PUBLIC_PHOTO = { status: "APPROVED", user: { isPrivate: false } } as const;

const PRICE: Record<string, PriceLabel> = { BUDGET: "Budget", MID: "Mid", PREMIUM: "Premium", LUXURY: "Luxury" };

/**
 * Launch profiles ship placeholder likes and ratings (seedFollowers, seedRating, seedRatingCount).
 * They're kept in the database but hidden, so only real members' numbers appear. Flip to bring them back.
 */
const SHOW_PLACEHOLDER_COUNTS = false;

export async function getAllBrands(): Promise<BrandView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const [brands, sums] = await Promise.all([
    db.brand.findMany({
      orderBy: { name: "asc" },
      include: { tags: { select: { name: true } }, _count: { select: { users: true } } },
    }),
    db.brandRating.groupBy({ by: ["brandId"], _sum: { rating: true }, _count: { _all: true } }),
  ]);
  const real = new Map(sums.map((s) => [s.brandId, { sum: s._sum.rating ?? 0, n: s._count._all }]));

  return brands.map((b) => {
    const r = real.get(b.id) ?? { sum: 0, n: 0 };
    // The launch profiles carry placeholder "community baselines". Off, so every number shown is a real member's.
    const seedCount = SHOW_PLACEHOLDER_COUNTS ? b.seedRatingCount : 0;
    const ratingCount = seedCount + r.n;
    // Member ratings are 0–10 scores; the baselines were written as 0–5 stars, so double them.
    const rating = ratingCount > 0 ? (b.seedRating * 2 * seedCount + r.sum) / ratingCount : null;
    const facts = FACTS[b.id]; // the code is newer than the database's copy, which only changes on a seed
    return {
      id: b.id,
      slug: b.slug,
      name: b.name,
      category: b.category,
      origin: b.origin,
      priceRange: b.priceRange ? PRICE[b.priceRange] : null,
      description: b.description,
      tags: b.tags.map((t) => t.name),
      rating: rating === null ? null : Math.round(rating * 10) / 10,
      ratingCount,
      followers: (SHOW_PLACEHOLDER_COUNTS ? b.seedFollowers : 0) + b._count.users,
      fastFashion: facts ? FAST_FASHION.has(b.id) : b.fastFashion,
      madeIn: facts?.madeIn ?? b.madeIn,
      ecoScore: facts?.eco ?? b.ecoScore,
      ecoNote: facts?.note ?? b.ecoNote,
    };
  });
}

export async function getBrand(slug: string) {
  return (await getAllBrands()).find((b) => b.slug === slug) ?? null;
}

export async function getBrandSlugs() {
  return (await getAllBrands()).map((b) => b.slug);
}

/** Same category weighs most, then shared tags, then price tier; ties go to the better rated. */
export async function getSimilarBrands(brand: BrandView, limit = 4) {
  return (await getAllBrands())
    .filter((b) => b.id !== brand.id)
    .map((b) => ({
      brand: b,
      score:
        (b.category && b.category === brand.category ? 3 : 0) +
        b.tags.filter((t) => brand.tags.includes(t)).length +
        (b.priceRange && b.priceRange === brand.priceRange ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || (b.brand.rating ?? -1) - (a.brand.rating ?? -1))
    .slice(0, limit)
    .map((s) => s.brand);
}

export async function getDrops(): Promise<DropView[]> {
  const brands = new Map((await getAllBrands()).map((b) => [b.id, b]));
  return DROPS.flatMap(({ brandId, ...d }) => {
    const brand = brands.get(brandId);
    return brand ? [{ ...d, brandSlug: brand.slug, brandName: brand.name }] : [];
  }).sort(byDate);
}

export async function getBrandDrops(brandSlug: string) {
  return (await getDrops()).filter((d) => d.brandSlug === brandSlug);
}

/** Drops from today on. Cached hourly, so "today" moves forward on its own. */
export async function getUpcomingDrops(limit?: number): Promise<DropView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (await getDrops()).filter((d) => isUpcoming(d.date, today));
  return limit ? upcoming.slice(0, limit) : upcoming;
}

/** Latest written reviews for a brand. Public, so cached with the catalogue. */
export async function getBrandReviews(brandId: string, limit = 12): Promise<ReviewView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const rows = await db.brandRating.findMany({
    where: { brandId, review: { not: null } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: { user: { select: { displayName: true, username: true, isPrivate: true } } },
  });
  return rows
    .filter((r) => r.review?.trim() && hasAuthor(r))
    .map((r) => ({
      id: r.id,
      author: r.user.displayName ?? "A member",
      authorUsername: r.user.isPrivate ? null : r.user.username,
      rating: r.rating,
      review: r.review!.trim(),
      date: r.updatedAt.toISOString().slice(0, 10),
    }));
}

/** What members who own pieces say about sizing, quality and buying again. */
export async function getFitReport(brandId: string): Promise<FitReport> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const rows = await db.pieceRating.findMany({
    where: { piece: { brandId } },
    select: { trueToSize: true, quality: true, wouldBuyAgain: true },
  });
  const fit = { small: 0, tts: 0, large: 0 };
  for (const r of rows) {
    if (r.trueToSize === "RUNS_SMALL") fit.small++;
    else if (r.trueToSize === "TRUE_TO_SIZE") fit.tts++;
    else if (r.trueToSize === "RUNS_LARGE") fit.large++;
  }
  const fitTotal = fit.small + fit.tts + fit.large;
  const top = (Object.entries({ RUNS_SMALL: fit.small, TRUE_TO_SIZE: fit.tts, RUNS_LARGE: fit.large }) as [FitLabel, number][])
    .sort((a, b) => b[1] - a[1])[0];
  const qualities = rows.map((r) => r.quality).filter((q): q is number => q !== null);
  const again = rows.map((r) => r.wouldBuyAgain).filter((v): v is boolean => v !== null);

  return {
    reports: rows.length,
    fit,
    // One report is an anecdote; wait for two before calling it.
    verdict: fitTotal >= 2 && top[1] / fitTotal >= 0.5 ? top[0] : null,
    quality: qualities.length ? Math.round((qualities.reduce((a, b) => a + b, 0) / qualities.length) * 10) / 10 : null,
    buyAgain: again.length ? again.filter(Boolean).length / again.length : null,
  };
}

/** A member's public page: houses kept, verdicts given, pieces owned. Null if no such member. */
export async function getMemberProfile(username: string): Promise<MemberProfile | null> {
  "use cache";
  cacheLife("hours");
  // Every member action already refreshes this tag.
  cacheTag(TAGS.brands);

  const user = await db.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      bio: true,
      isPrivate: true,
      createdAt: true,
      _count: { select: { followers: true, following: true } },
      lists: { orderBy: { updatedAt: "desc" }, select: listSelect },
      wears: {
        orderBy: { day: "desc" },
        take: 30,
        select: { day: true, piece: { select: { id: true, name: true, brand: { select: { slug: true, name: true } } } } },
      },
      collection: { orderBy: { createdAt: "desc" }, select: { brandId: true } },
      brandRatings: { orderBy: { updatedAt: "desc" }, select: { brandId: true, rating: true, review: true, updatedAt: true } },
      wishlist: {
        where: { status: "OWNED" },
        orderBy: { createdAt: "desc" },
        select: {
          piece: {
            select: {
              id: true,
              name: true,
              category: true,
              brand: { select: { slug: true, name: true } },
              ratings: { select: { userId: true, rating: true, quality: true, trueToSize: true, wouldBuyAgain: true, review: true } },
            },
          },
        },
      },
    },
  });
  if (!user) return null;

  const byId = new Map((await getAllBrands()).map((b) => [b.id, b]));
  return {
    username: user.username,
    isPrivate: user.isPrivate,
    name: user.displayName ?? "A member",
    bio: user.bio,
    since: user.createdAt.toISOString().slice(0, 10),
    followers: user._count.followers,
    following: user._count.following,
    lists: user.lists
      .map((l) => toSummary({ ...l, user: { username: user.username, displayName: user.displayName, isPrivate: user.isPrivate } }, byId))
      .filter((l) => l.count > 0),
    diary: user.wears.map((w) => ({
      day: w.day.toISOString().slice(0, 10),
      piece: { id: w.piece.id, name: w.piece.name },
      brand: w.piece.brand,
    })),
    kept: user.collection.map((c) => byId.get(c.brandId)).filter((b): b is BrandView => !!b),
    verdicts: user.brandRatings.flatMap((r) => {
      const brand = byId.get(r.brandId);
      return brand
        ? [{ brand, rating: r.rating, review: r.review, date: r.updatedAt.toISOString().slice(0, 10) }]
        : [];
    }),
    pieces: user.wishlist.map(({ piece }) => {
      const mine = piece.ratings.find((r) => r.userId === user.id);
      return {
        id: piece.id,
        name: piece.name,
        category: piece.category,
        status: "OWNED" as const,
        brandSlug: piece.brand.slug,
        brandName: piece.brand.name,
        rating: mine?.rating ?? null,
        quality: mine?.quality ?? null,
        fit: mine?.trueToSize ?? null,
        wouldBuyAgain: mine?.wouldBuyAgain ?? null,
        review: mine?.review ?? null,
      };
    }),
  };
}

// ---- Lists ----

const listSelect = {
  id: true,
  title: true,
  note: true,
  updatedAt: true,
  items: { orderBy: { position: "asc" }, select: { brandId: true } },
} as const;

type ListRow = {
  id: string;
  title: string;
  note: string | null;
  updatedAt: Date;
  items: { brandId: string }[];
  user: { username: string; displayName: string | null; isPrivate: boolean };
};

function toSummary(l: ListRow, byId: Map<string, BrandView>): ListSummary {
  const brands = l.items.map((i) => byId.get(i.brandId)).filter((b): b is BrandView => !!b);
  return {
    id: l.id,
    title: l.title,
    note: l.note,
    owner: { username: l.user.username, name: l.user.displayName ?? "A member" },
    count: brands.length,
    brands: brands.slice(0, 4),
    updated: l.updatedAt.toISOString().slice(0, 10),
  };
}

const ownerSelect = { select: { username: true, displayName: true, isPrivate: true } } as const;

/** One list with every house, or null. Callers hide private owners' lists from others. */
export async function getList(id: string): Promise<ListView | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const l = await db.list.findUnique({ where: { id }, select: { ...listSelect, user: ownerSelect } });
  if (!l) return null;
  const byId = new Map((await getAllBrands()).map((b) => [b.id, b]));
  return {
    ...toSummary(l, byId),
    ownerPrivate: l.user.isPrivate,
    items: l.items.map((i) => byId.get(i.brandId)).filter((b): b is BrandView => !!b),
  };
}

/** Recently updated lists from public members, optionally only those featuring a house. */
export async function getPublicLists(opts: { brandId?: string; limit?: number } = {}): Promise<ListSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const rows = await db.list.findMany({
    where: {
      user: { isPrivate: false },
      items: opts.brandId ? { some: { brandId: opts.brandId } } : { some: {} },
    },
    orderBy: { updatedAt: "desc" },
    take: opts.limit ?? 24,
    select: { ...listSelect, user: ownerSelect },
  });
  const byId = new Map((await getAllBrands()).map((b) => [b.id, b]));
  return rows.map((l) => toSummary(l, byId));
}

// ---- Catalogue pieces and site activity ----

/**
 * A brand's pieces: the signature catalogue first (in order), then pieces members added
 * that someone still owns or wants, most owned first.
 */
export async function getBrandPieces(brandId: string): Promise<CataloguePiece[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const rows = await db.piece.findMany({
    where: { brandId, OR: [{ createdById: null }, { users: { some: {} } }] },
    select: {
      id: true,
      name: true,
      category: true,
      createdById: true,
      position: true,
      users: { select: { status: true, user: { select: { isPrivate: true } } } },
      photos: { where: PUBLIC_PHOTO, orderBy: { createdAt: "desc" }, take: 1, select: { path: true } },
    },
  });
  return rows
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      owners: p.users.filter((u) => u.status === "OWNED").length,
      wanters: p.users.filter((u) => u.status === "WISHLIST").length,
      signature: p.createdById === null,
      photo: p.photos[0] ? photoUrl(p.photos[0].path) : stockPhotoUrl(p.id),
      position: p.position ?? 999,
    }))
    .sort((a, b) => Number(b.signature) - Number(a.signature) || a.position - b.position || b.owners - a.owners)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .map(({ position, ...p }) => p);
}

/**
 * Brands with the most member activity (ratings and likes) in the last 7 days.
 * `weekly` is false when the week was quiet and the list falls back to the most liked.
 */
export async function getPopularBrands(limit = 12): Promise<{ weekly: boolean; brands: BrandView[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [ratings, likes, all] = await Promise.all([
    db.brandRating.groupBy({ by: ["brandId"], where: { updatedAt: { gte: since } }, _count: { _all: true } }),
    db.userBrand.groupBy({ by: ["brandId"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    getAllBrands(),
  ]);
  const score = new Map<string, number>();
  for (const r of [...ratings, ...likes]) score.set(r.brandId, (score.get(r.brandId) ?? 0) + r._count._all);

  const byFollowers = (a: BrandView, b: BrandView) =>
    b.followers - a.followers || (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name);
  const hot = all.filter((b) => score.has(b.id)).sort((a, b) => score.get(b.id)! - score.get(a.id)! || byFollowers(a, b));
  const rest = all.filter((b) => !score.has(b.id)).sort(byFollowers);
  return { weekly: hot.length >= 3, brands: [...hot, ...rest].slice(0, limit) };
}

export type LoggedItem = {
  id: string;
  at: string;
  member: { username: string; name: string };
  brand: BrandView;
  rating: number;
  review: string | null;
};

/** The latest brand ratings from public members, site-wide. */
export async function getRecentlyLogged(limit = 12): Promise<LoggedItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.brands);

  const [rows, all] = await Promise.all([
    db.brandRating.findMany({
      where: { user: { isPrivate: false } },
      orderBy: { updatedAt: "desc" },
      take: limit,
      select: {
        id: true,
        rating: true,
        review: true,
        updatedAt: true,
        brandId: true,
        user: { select: { username: true, displayName: true } },
      },
    }),
    getAllBrands(),
  ]);
  const byId = new Map(all.map((b) => [b.id, b]));
  return rows.flatMap((r) => {
    const brand = byId.get(r.brandId);
    return brand && hasAuthor(r)
      ? [{
          id: r.id,
          at: r.updatedAt.toISOString(),
          member: { username: r.user.username, name: r.user.displayName ?? "A member" },
          brand,
          rating: r.rating,
          review: r.review?.trim() || null,
        }]
      : [];
  });
}

export type PieceDetail = {
  /** Approved photos from owners, newest first. */
  photos: { id: string; url: string; by: string; username: string }[];
  /** An openly licensed photo, shown until an owner adds one. */
  stock: (StockPhoto & { url: string }) | null;
  id: string;
  name: string;
  category: string | null;
  signature: boolean;
  brand: BrandView;
  owners: number;
  wanters: number;
  wears: number;
  fit: FitReport;
  /** Sizes owners report, most common first. */
  sizes: { size: string; n: number }[];
  rating: number | null;
  reviews: { id: string; author: string; authorUsername: string | null; rating: number; review: string; date: string }[];
};

/** Everything public about one piece. Null if it doesn't exist (or is a private draft nobody owns). */
export async function getPiece(id: string): Promise<PieceDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const p = await db.piece.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      category: true,
      createdById: true,
      brandId: true,
      users: { select: { status: true, size: true } },
      _count: { select: { wears: true } },
      photos: {
        where: PUBLIC_PHOTO,
        orderBy: { createdAt: "desc" },
        take: 12,
        select: { id: true, path: true, user: { select: { displayName: true, username: true } } },
      },
      ratings: {
        orderBy: { updatedAt: "desc" },
        select: {
          id: true, rating: true, quality: true, trueToSize: true, wouldBuyAgain: true, review: true, updatedAt: true,
          user: { select: { displayName: true, username: true, isPrivate: true } },
        },
      },
    },
  });
  if (!p || (p.createdById !== null && p.users.length === 0)) return null;
  const brand = (await getAllBrands()).find((b) => b.id === p.brandId);
  if (!brand) return null;

  const fit = { small: 0, tts: 0, large: 0 };
  for (const r of p.ratings) {
    if (r.trueToSize === "RUNS_SMALL") fit.small++;
    else if (r.trueToSize === "TRUE_TO_SIZE") fit.tts++;
    else if (r.trueToSize === "RUNS_LARGE") fit.large++;
  }
  const fitTotal = fit.small + fit.tts + fit.large;
  const top = (Object.entries({ RUNS_SMALL: fit.small, TRUE_TO_SIZE: fit.tts, RUNS_LARGE: fit.large }) as [FitLabel, number][])
    .sort((a, b) => b[1] - a[1])[0];
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
  const again = p.ratings.map((r) => r.wouldBuyAgain).filter((v): v is boolean => v !== null);

  return {
    id: p.id,
    name: p.name,
    category: p.category,
    signature: p.createdById === null,
    photos: p.photos.map((x) => ({ id: x.id, url: photoUrl(x.path), by: x.user.displayName ?? "A member", username: x.user.username })),
    stock: stockPhotoUrl(p.id) ? { ...STOCK_PHOTOS[p.id], url: stockPhotoUrl(p.id)! } : null,
    brand,
    owners: p.users.filter((u) => u.status === "OWNED").length,
    wanters: p.users.filter((u) => u.status === "WISHLIST").length,
    wears: p._count.wears,
    sizes: tallySizes(p.users.filter((u) => u.status === "OWNED").map((u) => u.size)),
    rating: avg(p.ratings.map((r) => r.rating)),
    fit: {
      reports: p.ratings.length,
      fit,
      verdict: fitTotal >= 2 && top[1] / fitTotal >= 0.5 ? top[0] : null,
      quality: avg(p.ratings.map((r) => r.quality).filter((q): q is number => q !== null)),
      buyAgain: again.length ? again.filter(Boolean).length / again.length : null,
    },
    reviews: p.ratings
      .filter((r) => r.review?.trim() && hasAuthor(r))
      .map((r) => ({
        id: r.id,
        author: r.user.displayName ?? "A member",
        authorUsername: r.user.isPrivate ? null : r.user.username,
        rating: r.rating,
        review: r.review!.trim(),
        date: r.updatedAt.toISOString().slice(0, 10),
      })),
  };
}

/** A member's year (UTC calendar year) for Year in review. Null if no such member. */
export async function getMemberYear(username: string, year: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  const user = await db.user.findUnique({
    where: { username },
    select: {
      username: true,
      displayName: true,
      isPrivate: true,
      wears: {
        where: { day: { gte: from, lt: to } },
        select: { day: true, piece: { select: { id: true, name: true, brand: { select: { name: true, category: true } } } } },
      },
      brandRatings: { where: { updatedAt: { gte: from, lt: to } }, select: { rating: true, brand: { select: { name: true } } } },
      collection: { where: { createdAt: { gte: from, lt: to } }, select: { brand: { select: { name: true, category: true } } } },
      _count: { select: { wishlist: { where: { status: "OWNED", createdAt: { gte: from, lt: to } } } } },
    },
  });
  if (!user) return null;
  const { summariseYear } = await import("@/lib/year");
  return {
    username: user.username,
    name: user.displayName ?? "A member",
    isPrivate: user.isPrivate,
    year,
    summary: summariseYear({
      wears: user.wears.map((w) => ({
        day: w.day.toISOString().slice(0, 10),
        pieceId: w.piece.id,
        piece: w.piece.name,
        brand: w.piece.brand.name,
        kind: w.piece.brand.category,
      })),
      ratings: user.brandRatings.map((r) => ({ brand: r.brand.name, rating: r.rating })),
      likes: user.collection.map((c) => ({ brand: c.brand.name, kind: c.brand.category })),
      newPieces: user._count.wishlist,
    }),
  };
}

/** Every searchable piece: the signature catalogue plus member pieces someone owns. */
export async function getPieceIndex() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);

  const rows = await db.piece.findMany({
    where: { OR: [{ createdById: null }, { users: { some: { status: "OWNED" } } }] },
    select: { id: true, name: true, category: true, brand: { select: { name: true } } },
    take: 5000,
  });
  return rows.map((p) => ({ id: p.id, name: p.name, brand: p.brand.name, category: p.category }));
}
