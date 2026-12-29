"use server";

import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { ensureViewer } from "@/lib/data/viewer";
import { TAGS } from "@/lib/data/queries";
import { PIECE_TYPES } from "@/lib/data/pieces";
import { clerkClient } from "@clerk/nextjs/server";
import { preparePhoto, removeStoredPhotos, storePhoto } from "@/lib/photos";
import { PRIVATE_BUCKET, privatePhotoUrl, sourceLink } from "@/lib/photo-url";
import { fetchImage } from "@/lib/fetch-image";
import { DROPS } from "@/lib/data/drops";
import { dropOf } from "@/lib/photo-queue";
import { appendKeys, matchBrands, parseImport, MAX_IMPORT } from "@/lib/import";
import { isBucket, placeOf, planPlacement, scoreAll, scoreChanges, sortRanked, type Bucket, type Ranked } from "@/lib/ranking";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const SIGN_IN = { ok: false, error: "Sign in to keep an archive." } as const;

async function brandIdFor(slug: string) {
  const brand = await db.brand.findUnique({ where: { slug }, select: { id: true } });
  return brand?.id ?? null;
}

const MAX_REVIEW = 1200;

// ── Ranking brands against each other ───────────────────────────────────────

type CatRow = { id: string; brandId: string; bucket: number; rankKey: number; rating: number };

/** All of a member's ranked brands in one kind (null = brands with no kind). */
function categoryRows(userId: string, category: string | null) {
  return db.brandRating.findMany({
    where: { userId, brand: { category } },
    select: { id: true, brandId: true, bucket: true, rankKey: true, rating: true },
  });
}

const asRanked = (rows: CatRow[]): Ranked[] =>
  rows.filter((r) => isBucket(r.bucket)).map((r) => ({ id: r.brandId, bucket: r.bucket as Bucket, key: r.rankKey }));

/** Updates that bring every stored score in line with the current order (`skipId` is written separately). */
function rescoreOps(rows: CatRow[], skipId?: string) {
  const changes = scoreChanges(
    rows.filter((r) => isBucket(r.bucket)).map((r) => ({ id: r.brandId, bucket: r.bucket as Bucket, key: r.rankKey, rating: r.rating })),
    skipId,
  );
  return rows.filter((r) => changes.has(r.brandId)).map((r) => db.brandRating.update({ where: { id: r.id }, data: { rating: changes.get(r.brandId)! } }));
}

/**
 * The brands this member has already ranked in the same kind, best first, for the "which do you prefer?" game.
 * The brand being ranked is left out, so re-ranking works.
 */
export async function getRankingList(slug: string): Promise<
  Result<{ category: string | null; others: { id: string; name: string; bucket: Bucket }[] }>
> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const brand = await db.brand.findUnique({ where: { slug }, select: { id: true, category: true } });
  if (!brand) return { ok: false, error: "That house isn't in the archive." };
  const rows = await db.brandRating.findMany({
    where: { userId: user.id, brand: { category: brand.category }, brandId: { not: brand.id } },
    select: { brandId: true, bucket: true, rankKey: true, brand: { select: { name: true } } },
  });
  const names = new Map(rows.map((r) => [r.brandId, r.brand.name]));
  const others = sortRanked(asRanked(rows.map((r) => ({ ...r, id: r.brandId, rating: 0 })))).map((r) => ({
    id: r.id,
    name: names.get(r.id) ?? "",
    bucket: r.bucket,
  }));
  return { ok: true, data: { category: brand.category, others } };
}

/**
 * Put a brand in the member's ranking: in a bucket, just before `beforeId` (null = last in the bucket).
 * The client works out `beforeId` from the comparisons; the server only checks it's a real neighbour.
 */
export async function placeBrand(
  slug: string,
  bucket: number,
  beforeId: string | null,
): Promise<Result<{ score: number; rank: number; of: number; category: string | null }>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  if (!isBucket(bucket)) return { ok: false, error: "Pick how it was first." };
  const brand = await db.brand.findUnique({ where: { slug }, select: { id: true, category: true } });
  if (!brand) return { ok: false, error: "That house isn't in the archive." };
  if (await overLimit((since) => db.brandRating.count({ where: { userId: user.id, updatedAt: { gte: since } } }), 80)) return SLOW_DOWN;

  const rows = await categoryRows(user.id, brand.category);
  const others = rows.filter((r) => r.brandId !== brand.id);
  const plan = planPlacement(asRanked(others), bucket, beforeId);
  if (!plan.ok) return { ok: false, error: "Your ranking changed. Start again." };
  const rankKey = plan.key;

  // Neighbours whose keys were renumbered, then the final order in memory so every new score goes out in one batch.
  const fixes = others
    .filter((r) => plan.renumbered.has(r.brandId))
    .map((r) => db.brandRating.update({ where: { id: r.id }, data: { rankKey: plan.renumbered.get(r.brandId)! } }));
  const mine = rows.find((r) => r.brandId === brand.id);
  const after: CatRow[] = [
    ...others.map((r) => (plan.renumbered.has(r.brandId) ? { ...r, rankKey: plan.renumbered.get(r.brandId)! } : r)),
    { id: mine?.id ?? "new", brandId: brand.id, bucket, rankKey, rating: mine?.rating ?? -1 },
  ];
  const scores = scoreAll(asRanked(after));
  const ownScore = scores.get(brand.id)!;

  const others_ = rescoreOps(after, brand.id);
  await db.$transaction([
    ...fixes,
    db.brandRating.upsert({
      where: { userId_brandId: { userId: user.id, brandId: brand.id } },
      create: { userId: user.id, brandId: brand.id, rating: ownScore, bucket, rankKey },
      update: { rating: ownScore, bucket, rankKey },
    }),
    ...others_,
  ]);
  updateTag(TAGS.brands);
  const place = placeOf(asRanked(after), brand.id)!;
  return { ok: true, data: { score: ownScore, rank: place.rank, of: place.of, category: brand.category } };
}

/**
 * Rank many brands at once from pasted text (best first, optional "# Fine" / "# Not for me" headings).
 * New brands go to the end of their group, per kind; brands already ranked are left exactly as they are.
 */
export async function importRankings(text: string): Promise<Result<{ added: number; alreadyRanked: string[]; unmatched: string[] }>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  if (typeof text !== "string" || text.length > 20000) return { ok: false, error: "That's too long to import." };
  const lines = parseImport(text);
  if (lines.length === 0) return { ok: false, error: "Paste a list of brands, one per line, best first." };
  if (lines.length > MAX_IMPORT) return { ok: false, error: `Import up to ${MAX_IMPORT} brands at a time.` };
  if (await overLimit((since) => db.brandRating.count({ where: { userId: user.id, updatedAt: { gte: since } } }), 400)) return SLOW_DOWN;

  const brands = await db.brand.findMany({ select: { id: true, name: true, slug: true, category: true } });
  const { matched, unmatched } = matchBrands(lines, brands);
  const mine = await db.brandRating.findMany({ where: { userId: user.id }, select: { brandId: true } });
  const have = new Set(mine.map((r) => r.brandId));
  const fresh = matched.filter((m) => !have.has(m.brand.id));
  const alreadyRanked = matched.filter((m) => have.has(m.brand.id)).map((m) => m.brand.name);

  const kinds = new Map<string | null, typeof fresh>();
  for (const m of fresh) kinds.set(m.brand.category, [...(kinds.get(m.brand.category) ?? []), m]);

  const ops = [];
  for (const [category, items] of kinds) {
    const rows = await categoryRows(user.id, category);
    const keys = appendKeys(asRanked(rows), items.map((m) => ({ id: m.brand.id, bucket: m.bucket })));
    const after: CatRow[] = [
      ...rows,
      ...items.map((m) => ({ id: "new", brandId: m.brand.id, bucket: m.bucket, rankKey: keys.get(m.brand.id)!, rating: -1 })),
    ];
    const scores = scoreAll(asRanked(after));
    for (const m of items) {
      const rating = scores.get(m.brand.id)!;
      ops.push(
        db.brandRating.create({ data: { userId: user.id, brandId: m.brand.id, rating, bucket: m.bucket, rankKey: keys.get(m.brand.id)! } }),
      );
    }
    // Existing brands may move down the scale now that the list is longer.
    const moved = scoreChanges(asRanked(after).map((r) => ({ ...r, rating: after.find((x) => x.brandId === r.id)!.rating })));
    for (const r of rows) if (moved.has(r.brandId)) ops.push(db.brandRating.update({ where: { id: r.id }, data: { rating: moved.get(r.brandId)! } }));
  }
  if (ops.length) {
    await db.$transaction(ops);
    updateTag(TAGS.brands);
  }
  return { ok: true, data: { added: fresh.length, alreadyRanked, unmatched } };
}

/** Remove a brand from the member's ranking (and its review). The brands below move up. */
export async function clearBrandRating(slug: string): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const brand = await db.brand.findUnique({ where: { slug }, select: { id: true, category: true } });
  if (!brand) return { ok: false, error: "That house isn't in the archive." };
  const rows = await categoryRows(user.id, brand.category);
  await db.$transaction([
    db.brandRating.deleteMany({ where: { userId: user.id, brandId: brand.id } }),
    ...rescoreOps(rows.filter((r) => r.brandId !== brand.id)),
  ]);
  updateTag(TAGS.brands);
  return { ok: true };
}

/** Write, change or (with "") remove the review on a brand you've ranked. */
export async function saveBrandReview(slug: string, review: string): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const brandId = await brandIdFor(slug);
  if (!brandId) return { ok: false, error: "That house isn't in the archive." };
  const text = review.trim().slice(0, MAX_REVIEW) || null;
  const done = await db.brandRating.updateMany({ where: { userId: user.id, brandId }, data: { review: text } });
  if (done.count === 0) return { ok: false, error: "Rank the brand first, then add a review." };
  updateTag(TAGS.brands);
  return { ok: true };
}

/** Add a brand to, or remove it from, the member's archive. Returns the new state. */
export async function setFollowing(slug: string, following: boolean): Promise<Result<boolean>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const brandId = await brandIdFor(slug);
  if (!brandId) return { ok: false, error: "That house isn't in the archive." };

  if (following) {
    await db.userBrand.upsert({
      where: { userId_brandId: { userId: user.id, brandId } },
      create: { userId: user.id, brandId },
      update: {},
    });
  } else {
    await db.userBrand.deleteMany({ where: { userId: user.id, brandId } });
  }
  updateTag(TAGS.brands);
  return { ok: true, data: following };
}

/** Save onboarding picks as follows and mark the member as onboarded. */
export async function saveOnboarding(brandIds: string[]): Promise<Result<number>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;

  const ids = [...new Set(brandIds.filter((id) => typeof id === "string"))].slice(0, 200);
  const known = await db.brand.findMany({ where: { id: { in: ids } }, select: { id: true } });

  await db.$transaction([
    db.userBrand.createMany({
      data: known.map((b) => ({ userId: user.id, brandId: b.id })),
      skipDuplicates: true,
    }),
    db.user.update({ where: { id: user.id }, data: { onboardedAt: new Date() } }),
  ]);
  updateTag(TAGS.brands);
  return { ok: true, data: known.length };
}

// ── Wardrobe: pieces a member owns or wants ────────────────────────────────

type Fit = "RUNS_SMALL" | "TRUE_TO_SIZE" | "RUNS_LARGE";
type Status = "OWNED" | "WISHLIST";

export type PieceInput = {
  name: string;
  category: string;
  status: Status;
  rating?: number | null;
  quality?: number | null;
  fit?: Fit | null;
  wouldBuyAgain?: boolean | null;
  review?: string | null;
};

const halfStar = (v: unknown) =>
  typeof v === "number" && v >= 0.5 && v <= 5 && Number.isInteger(v * 2) ? v : null;

function cleanPiece(input: PieceInput) {
  const name = String(input.name ?? "").trim().slice(0, 80);
  if (!name) return { error: "Give the piece a name." } as const;
  const category = (PIECE_TYPES as readonly string[]).includes(input.category) ? input.category : "Accessories";
  const status: Status = input.status === "WISHLIST" ? "WISHLIST" : "OWNED";
  const owned = status === "OWNED";
  return {
    piece: { name, category },
    status,
    // Only owners can judge fit and quality.
    rating: owned ? halfStar(input.rating) : null,
    quality: owned ? halfStar(input.quality) : null,
    fit: owned && ["RUNS_SMALL", "TRUE_TO_SIZE", "RUNS_LARGE"].includes(input.fit ?? "") ? input.fit! : null,
    wouldBuyAgain: owned && typeof input.wouldBuyAgain === "boolean" ? input.wouldBuyAgain : null,
    review: owned ? input.review?.trim().slice(0, 600) || null : null,
  } as const;
}

/** Log a new piece from a brand into the member's wardrobe. */
export async function addPiece(slug: string, input: PieceInput): Promise<Result<string>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  if (await overLimit((since) => db.piece.count({ where: { createdById: user.id, createdAt: { gte: since } } }), 40)) return SLOW_DOWN;
  const brandId = await brandIdFor(slug);
  if (!brandId) return { ok: false, error: "That house isn't in the archive." };
  const c = cleanPiece(input);
  if ("error" in c) return { ok: false, error: c.error! };

  const count = await db.userPiece.count({ where: { userId: user.id } });
  if (count >= 500) return { ok: false, error: "Your wardrobe is full — remove a piece first." };

  const piece = await db.$transaction(async (tx) => {
    const p = await tx.piece.create({ data: { ...c.piece, brandId, createdById: user.id } });
    await tx.userPiece.create({ data: { userId: user.id, pieceId: p.id, status: c.status } });
    if (c.rating !== null) {
      await tx.pieceRating.create({
        data: {
          userId: user.id, pieceId: p.id, rating: c.rating, quality: c.quality,
          trueToSize: c.fit, wouldBuyAgain: c.wouldBuyAgain, review: c.review,
        },
      });
    }
    return p;
  });
  updateTag(TAGS.brands);
  return { ok: true, data: piece.id };
}

/** Edit a piece the member logged: details, status and their verdict on it. */
export async function updatePiece(pieceId: string, input: PieceInput): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const owned = await db.userPiece.findUnique({ where: { userId_pieceId: { userId: user.id, pieceId } } });
  if (!owned) return { ok: false, error: "That piece isn't in your wardrobe." };
  const c = cleanPiece(input);
  if ("error" in c) return { ok: false, error: c.error! };

  const photos = c.status === "WISHLIST" ? await photoPaths({ userId: user.id, pieceId }) : [];
  await db.$transaction(async (tx) => {
    const piece = await tx.piece.findUnique({ where: { id: pieceId }, select: { createdById: true } });
    if (c.status === "WISHLIST") await tx.piecePhoto.deleteMany({ where: { userId: user.id, pieceId } });
    if (piece?.createdById === user.id) await tx.piece.update({ where: { id: pieceId }, data: c.piece });
    await tx.userPiece.update({
      where: { userId_pieceId: { userId: user.id, pieceId } },
      data: c.status === "WISHLIST" ? { status: c.status, price: null, size: null } : { status: c.status },
    });
    if (c.status === "WISHLIST") await tx.wear.deleteMany({ where: { userId: user.id, pieceId } });
    if (c.rating === null) {
      await tx.pieceRating.deleteMany({ where: { userId: user.id, pieceId } });
    } else {
      const verdict = {
        rating: c.rating, quality: c.quality, trueToSize: c.fit, wouldBuyAgain: c.wouldBuyAgain, review: c.review,
      };
      await tx.pieceRating.upsert({
        where: { userId_pieceId: { userId: user.id, pieceId } },
        create: { userId: user.id, pieceId, ...verdict },
        update: verdict,
      });
    }
  });
  await removeStoredPhotos(photos);
  updateTag(TAGS.brands);
  return { ok: true };
}

/** Remove a piece from the member's wardrobe (and the piece itself if only they had it). */
export async function removePiece(pieceId: string): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;

  const photos = await photoPaths({ userId: user.id, pieceId });
  const privatePhotos = await privatePaths({ pieceId });
  const gone = await db.$transaction(async (tx) => {
    await tx.piecePhoto.deleteMany({ where: { userId: user.id, pieceId } });
    await tx.pieceRating.deleteMany({ where: { userId: user.id, pieceId } });
    await tx.wear.deleteMany({ where: { userId: user.id, pieceId } });
    await tx.userPiece.deleteMany({ where: { userId: user.id, pieceId } });
    const others = await tx.userPiece.count({ where: { pieceId } });
    const piece = await tx.piece.findUnique({ where: { id: pieceId }, select: { createdById: true } });
    const last = others === 0 && piece?.createdById === user.id;
    if (last) await tx.piece.delete({ where: { id: pieceId } });
    return last;
  });
  await removeStoredPhotos(photos);
  if (gone) await removeStoredPhotos(privatePhotos, PRIVATE_BUCKET);
  updateTag(TAGS.brands);
  return { ok: true };
}

/**
 * Mark any piece (catalogue or member-added) as owned or wanted, or pass null to clear it.
 * Wanting a piece drops the member's verdict on it: only owners rate fit and quality.
 */
export async function setPieceStatus(pieceId: string, status: Status | null): Promise<Result<Status | null>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const piece = await db.piece.findUnique({ where: { id: pieceId }, select: { id: true } });
  if (!piece) return { ok: false, error: "That piece isn't in the archive." };

  if (status === null) return (await removePiece(pieceId)).ok ? { ok: true, data: null } : { ok: false, error: "Couldn't remove it." };
  if (status !== "OWNED" && status !== "WISHLIST") return { ok: false, error: "Unknown status." };

  const existing = await db.userPiece.findUnique({ where: { userId_pieceId: { userId: user.id, pieceId } } });
  if (!existing && (await db.userPiece.count({ where: { userId: user.id } })) >= 500) {
    return { ok: false, error: "Your wardrobe is full — remove a piece first." };
  }
  const photos = status === "WISHLIST" ? await photoPaths({ userId: user.id, pieceId }) : [];
  await db.$transaction([
    db.userPiece.upsert({
      where: { userId_pieceId: { userId: user.id, pieceId } },
      create: { userId: user.id, pieceId, status },
      update: status === "WISHLIST" ? { status, price: null, size: null } : { status },
    }),
    // Only owners rate, wear and photograph pieces.
    ...(status === "WISHLIST"
      ? [
          db.piecePhoto.deleteMany({ where: { userId: user.id, pieceId } }),
          db.pieceRating.deleteMany({ where: { userId: user.id, pieceId } }),
          db.wear.deleteMany({ where: { userId: user.id, pieceId } }),
        ]
      : []),
  ]);
  await removeStoredPhotos(photos);
  updateTag(TAGS.brands);
  return { ok: true, data: status };
}

/** Set the short bio shown on the member's public page. Empty clears it. */
export async function updateBio(bio: string): Promise<Result<string | null>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const text = String(bio ?? "").replace(/\s+/g, " ").trim().slice(0, 160) || null;
  await db.user.update({ where: { id: user.id }, data: { bio: text } });
  updateTag(TAGS.brands);
  return { ok: true, data: text };
}

/** Follow or unfollow another member. Returns the new state. */
export async function followMember(username: string, follow: boolean): Promise<Result<boolean>> {
  const user = await ensureViewer();
  if (!user) return { ok: false, error: "Sign in to follow members." };
  const target = await db.user.findUnique({ where: { username }, select: { id: true } });
  if (!target) return { ok: false, error: "That member isn't in the archive." };
  if (target.id === user.id) return { ok: false, error: "You can't follow yourself." };
  if (follow && (await overLimit((since) => db.follow.count({ where: { followerId: user.id, createdAt: { gte: since } } }), 200))) return SLOW_DOWN;
  if (follow && (await db.user.findUnique({ where: { id: target.id }, select: { isPrivate: true } }))?.isPrivate) {
    return { ok: false, error: "This archive is private." };
  }

  const key = { followerId: user.id, followingId: target.id };
  if (follow) {
    await db.follow.upsert({ where: { followerId_followingId: key }, create: key, update: {} });
  } else {
    await db.follow.deleteMany({ where: key });
  }
  updateTag(TAGS.brands);
  return { ok: true, data: follow };
}

/** Make the member's archive private (or public again). */
export async function setPrivate(isPrivate: boolean): Promise<Result<boolean>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  await db.user.update({ where: { id: user.id }, data: { isPrivate: !!isPrivate } });
  updateTag(TAGS.brands);
  return { ok: true, data: !!isPrivate };
}

/** Mark every current notice as read. */
export async function markNoticesSeen(): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  await db.user.update({ where: { id: user.id }, data: { noticesSeenAt: new Date() } });
  return { ok: true };
}

// ---- Lists ----

const MAX_LIST_TITLE = 80;
const MAX_LIST_NOTE = 400;
const MAX_LIST_ITEMS = 100;

async function ownList(listId: string) {
  const user = await ensureViewer();
  if (!user) return null;
  return db.list.findFirst({ where: { id: listId, userId: user.id }, select: { id: true } });
}

/** Create a list, optionally starting it with one house. Returns the new list's id. */
export async function createList(title: string, note?: string | null, firstSlug?: string): Promise<Result<string>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  if (await overLimit((since) => db.list.count({ where: { userId: user.id, createdAt: { gte: since } } }), 20)) return SLOW_DOWN;
  const name = title.trim().slice(0, MAX_LIST_TITLE);
  if (!name) return { ok: false, error: "Give the list a title." };
  if ((await db.list.count({ where: { userId: user.id } })) >= 50) {
    return { ok: false, error: "Fifty lists is the limit." };
  }
  const brandId = firstSlug ? await brandIdFor(firstSlug) : null;
  const list = await db.list.create({
    data: {
      userId: user.id,
      title: name,
      note: note?.trim().slice(0, MAX_LIST_NOTE) || null,
      ...(brandId && { items: { create: { brandId, position: 0 } } }),
    },
  });
  updateTag(TAGS.brands);
  return { ok: true, data: list.id };
}

export async function updateList(listId: string, title: string, note: string | null): Promise<Result> {
  if (!(await ownList(listId))) return { ok: false, error: "That list isn't yours." };
  const name = title.trim().slice(0, MAX_LIST_TITLE);
  if (!name) return { ok: false, error: "Give the list a title." };
  await db.list.update({
    where: { id: listId },
    data: { title: name, note: note?.trim().slice(0, MAX_LIST_NOTE) || null },
  });
  updateTag(TAGS.brands);
  return { ok: true };
}

export async function deleteList(listId: string): Promise<Result> {
  if (!(await ownList(listId))) return { ok: false, error: "That list isn't yours." };
  await db.list.delete({ where: { id: listId } });
  updateTag(TAGS.brands);
  return { ok: true };
}

/** Add a house to the end of a list, or take it off. */
export async function setListItem(listId: string, slug: string, include: boolean): Promise<Result> {
  if (!(await ownList(listId))) return { ok: false, error: "That list isn't yours." };
  const brandId = await brandIdFor(slug);
  if (!brandId) return { ok: false, error: "That house isn't in the archive." };

  if (include) {
    const agg = await db.listItem.aggregate({ where: { listId }, _max: { position: true }, _count: true });
    if (agg._count >= MAX_LIST_ITEMS) return { ok: false, error: "A list holds up to 100 houses." };
    await db.listItem.upsert({
      where: { listId_brandId: { listId, brandId } },
      create: { listId, brandId, position: (agg._max.position ?? -1) + 1 },
      update: {},
    });
  } else {
    await db.listItem.deleteMany({ where: { listId, brandId } });
  }
  await db.list.update({ where: { id: listId }, data: { updatedAt: new Date() } });
  updateTag(TAGS.brands);
  return { ok: true };
}

/** Move a house one place up (-1) or down (1). */
export async function moveListItem(listId: string, slug: string, dir: -1 | 1): Promise<Result> {
  if (!(await ownList(listId))) return { ok: false, error: "That list isn't yours." };
  const items = await db.listItem.findMany({
    where: { listId },
    orderBy: { position: "asc" },
    select: { brandId: true, brand: { select: { slug: true } } },
  });
  const i = items.findIndex((it) => it.brand.slug === slug);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return { ok: true };
  [items[i], items[j]] = [items[j], items[i]];
  // Renumber so positions stay dense.
  await db.$transaction(
    items.map((it, position) =>
      db.listItem.update({ where: { listId_brandId: { listId, brandId: it.brandId } }, data: { position } }),
    ),
  );
  updateTag(TAGS.brands);
  return { ok: true };
}

// ── Rate limits ─────────────────────────────────────────────────────────────

/** True when a member has made `max` or more rows of this kind in the last `hours`. */
async function overLimit(count: (since: Date) => Promise<number>, max: number, hours = 24) {
  return (await count(new Date(Date.now() - hours * 3600 * 1000))) >= max;
}
const SLOW_DOWN = { ok: false, error: "That's a lot in one day. Try again tomorrow." } as const;

// ── Wardrobe value and wears ────────────────────────────────────────────────

/** What the member paid for a piece they own, in whole dollars. null clears it. */
export async function setPiecePrice(pieceId: string, price: number | null): Promise<Result<number | null>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const value = price === null ? null : Math.round(Number(price));
  if (value !== null && !(Number.isFinite(value) && value >= 0 && value <= 100000)) {
    return { ok: false, error: "Enter a price between $0 and $100,000." };
  }
  const owned = await db.userPiece.updateMany({ where: { userId: user.id, pieceId, status: "OWNED" }, data: { price: value } });
  if (owned.count === 0) return { ok: false, error: "Mark the piece as owned first." };
  return { ok: true, data: value };
}

/** The size the member owns, as on the label. Empty clears it. Public, to help others size up. */
export async function setPieceSize(pieceId: string, size: string): Promise<Result<string | null>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const value = size.trim().replace(/\s+/g, " ").slice(0, 16) || null;
  if (value && !/^[\p{L}\p{N} .,/x½-]+$/u.test(value)) return { ok: false, error: "Use the size as printed, e.g. M, 32x32 or UK 9." };
  const owned = await db.userPiece.updateMany({ where: { userId: user.id, pieceId, status: "OWNED" }, data: { size: value } });
  if (owned.count === 0) return { ok: false, error: "Mark the piece as owned first." };
  updateTag(TAGS.brands);
  return { ok: true, data: value };
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Log (or undo) wearing a piece on a day, default today. Only owned pieces can be worn.
 * Returns whether it's now logged for that day.
 */
export async function toggleWear(pieceId: string, day?: string): Promise<Result<boolean>> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const today = isoDay(new Date());
  const target = day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : today;
  if (target > today) return { ok: false, error: "You can't log a wear in the future." };

  const owned = await db.userPiece.findUnique({ where: { userId_pieceId: { userId: user.id, pieceId } } });
  if (owned?.status !== "OWNED") return { ok: false, error: "Mark the piece as owned first." };

  const date = new Date(`${target}T00:00:00Z`);
  const key = { userId_pieceId_day: { userId: user.id, pieceId, day: date } };
  if (await db.wear.findUnique({ where: key })) {
    await db.wear.delete({ where: key });
    updateTag(TAGS.brands);
    return { ok: true, data: false };
  }
  if (await overLimit((since) => db.wear.count({ where: { userId: user.id, createdAt: { gte: since } } }), 60)) return SLOW_DOWN;
  await db.wear.create({ data: { userId: user.id, pieceId, day: date } });
  updateTag(TAGS.brands);
  return { ok: true, data: true };
}

// ── Photos of owned pieces ──────────────────────────────────────────────────

const MAX_PHOTO_BYTES = 4_000_000;

async function photoPaths(where: { userId: string; pieceId?: string }) {
  return (await db.piecePhoto.findMany({ where, select: { path: true } })).map((p) => p.path);
}

async function privatePaths(where: { userId?: string; pieceId?: string | { in: string[] }; dropId?: string }) {
  return (await db.privatePhoto.findMany({ where, select: { path: true } })).map((p) => p.path);
}

/** Add or replace the member's photo of a piece, marking it as owned. Hidden from others until an admin approves it. */
export async function uploadPiecePhoto(pieceId: string, form: FormData): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  if (await overLimit((since) => db.piecePhoto.count({ where: { userId: user.id, createdAt: { gte: since } } }), 30)) return SLOW_DOWN;

  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo first." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "That photo is too large. Try one under 4 MB." };
  const photo = await preparePhoto(Buffer.from(await file.arrayBuffer()));
  if (!photo) return { ok: false, error: "That file isn't a photo we can read. Try a JPEG or PNG." };

  // It's a photo of theirs, so they own it.
  const mine = await db.userPiece.findUnique({ where: { userId_pieceId: { userId: user.id, pieceId } } });
  if (mine?.status !== "OWNED") {
    const res = await setPieceStatus(pieceId, "OWNED");
    if (!res.ok) return res;
  }

  let path: string;
  try {
    path = await storePhoto(photo.data);
  } catch (err) {
    console.error("[photos] upload", err);
    return { ok: false, error: "Photos aren't available right now. Try again shortly." };
  }
  const old = await photoPaths({ userId: user.id, pieceId });
  try {
    await db.$transaction([
      db.piecePhoto.deleteMany({ where: { userId: user.id, pieceId } }),
      db.piecePhoto.create({ data: { userId: user.id, pieceId, path, width: photo.width, height: photo.height } }),
    ]);
  } catch (err) {
    await removeStoredPhotos([path]); // e.g. the same photo sent twice at once
    console.error("[photos] save", err);
    return { ok: false, error: "The photo didn't save. Try again." };
  }
  await removeStoredPhotos(old);
  updateTag(TAGS.brands);
  return { ok: true };
}

/** Delete the member's own photo of a piece. */
export async function removePiecePhoto(pieceId: string): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const paths = await photoPaths({ userId: user.id, pieceId });
  await db.piecePhoto.deleteMany({ where: { userId: user.id, pieceId } });
  await removeStoredPhotos(paths);
  updateTag(TAGS.brands);
  return { ok: true };
}

// ── Trust: fact corrections and review reports ─────────────────────────────

const FACT_FIELDS = ["madeIn", "ecoScore", "fastFashion", "other"] as const;
export type FactField = (typeof FACT_FIELDS)[number];

/** Suggest a correction to a brand's facts. Goes to a review queue; nothing changes yet. */
export async function suggestFactCorrection(
  slug: string,
  field: FactField,
  suggestion: string,
  source?: string | null,
): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const brandId = await brandIdFor(slug);
  if (!brandId) return { ok: false, error: "That brand isn't in the archive." };
  if (!FACT_FIELDS.includes(field)) return { ok: false, error: "Choose which fact is wrong." };
  const text = suggestion.trim().slice(0, 600);
  if (text.length < 5) return { ok: false, error: "Say what it should be, in a few words." };
  const link = source?.trim().slice(0, 300) || null;
  if (link && !/^https?:\/\//i.test(link)) return { ok: false, error: "Sources should be a link starting with http." };
  if (await overLimit((since) => db.factReport.count({ where: { userId: user.id, createdAt: { gte: since } } }), 10)) return SLOW_DOWN;

  await db.factReport.create({ data: { brandId, userId: user.id, field, suggestion: text, source: link } });
  return { ok: true };
}

/** Flag a written review for moderation. Once per member per review. */
export async function reportReview(ratingId: string, reason: string): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  const rating = await db.brandRating.findUnique({ where: { id: ratingId }, select: { userId: true } });
  if (!rating) return { ok: false, error: "That review no longer exists." };
  if (rating.userId === user.id) return { ok: false, error: "You can't report your own review." };
  const why = reason.trim().slice(0, 300) || "No reason given";
  if (await overLimit((since) => db.reviewReport.count({ where: { userId: user.id, createdAt: { gte: since } } }), 20)) return SLOW_DOWN;

  await db.reviewReport.upsert({
    where: { ratingId_userId: { ratingId, userId: user.id } },
    create: { ratingId, userId: user.id, reason: why },
    update: { reason: why },
  });
  return { ok: true };
}

// ── Account ────────────────────────────────────────────────────────────────

/**
 * Permanently delete the member: every row they own, then their Clerk account.
 * `confirm` must be their username, so it can't fire by accident.
 */
export async function deleteAccount(confirm: string): Promise<Result> {
  const user = await ensureViewer();
  if (!user) return SIGN_IN;
  if (confirm.trim() !== user.username) return { ok: false, error: `Type ${user.username} to confirm.` };

  const userId = user.id;
  const photos = await photoPaths({ userId });
  const privatePhotos = await privatePaths({ userId });
  await db.$transaction(async (tx) => {
    // Pieces only this member logged, and nobody else has, go too.
    const own = await tx.piece.findMany({ where: { createdById: userId, users: { every: { userId } } }, select: { id: true } });
    await tx.wear.deleteMany({ where: { userId } });
    await tx.pieceRating.deleteMany({ where: { userId } });
    await tx.userPiece.deleteMany({ where: { userId } });
    await tx.piece.deleteMany({ where: { id: { in: own.map((p) => p.id) } } });
    await tx.brandRating.deleteMany({ where: { userId } });
    await tx.userBrand.deleteMany({ where: { userId } });
    await tx.user.delete({ where: { id: userId } }); // photo rows go with it
  });
  await removeStoredPhotos(photos);
  await removeStoredPhotos(privatePhotos, PRIVATE_BUCKET);
  try {
    await (await clerkClient()).users.deleteUser(user.clerkId);
  } catch {
    // Data is gone; a leftover Clerk login just starts a fresh, empty account.
  }
  updateTag(TAGS.brands);
  return { ok: true };
}

// ── Private photos (admins only) ───────────────────────────────────────────

const ADMINS_ONLY = { ok: false, error: "Admins only." } as const;

/** A photo that was just saved: its address (which only the admin can open) and size. */
export type SavedPhoto = { url: string; width: number; height: number };

/** What a key is for: a piece, or a drop if it came from dropKey(). */
const photoSubject = (key: string) => {
  const dropId = dropOf(key);
  return dropId === null ? { pieceId: key } : { dropId };
};

/** Store a picture as an admin's own photo of a piece or drop, in place of any they had. The caller checks who's asking. */
async function keepPrivatePhoto(userId: string, key: string, picture: Buffer, sourceUrl: string): Promise<Result<SavedPhoto>> {
  const subject = photoSubject(key);
  const known = "dropId" in subject ? DROPS.some((d) => d.id === subject.dropId) : await db.piece.findUnique({ where: { id: subject.pieceId }, select: { id: true } });
  if (!known) return { ok: false, error: "That isn't in the archive." };
  const photo = await preparePhoto(picture);
  if (!photo) return { ok: false, error: "That isn't a JPEG, PNG or WebP picture. Try another one." };

  let path: string;
  try {
    path = await storePhoto(photo.data, PRIVATE_BUCKET);
  } catch (err) {
    console.error("[photos] private upload", err);
    return { ok: false, error: "Photos aren't available right now. Try again shortly." };
  }
  const old = await privatePaths({ userId, ...subject });
  let id: string;
  try {
    const [, row] = await db.$transaction([
      db.privatePhoto.deleteMany({ where: { userId, ...subject } }),
      db.privatePhoto.create({ data: { userId, ...subject, path, sourceUrl, width: photo.width, height: photo.height } }),
    ]);
    id = row.id;
  } catch (err) {
    await removeStoredPhotos([path], PRIVATE_BUCKET);
    console.error("[photos] private save", err);
    return { ok: false, error: "The photo didn't save. Try again." };
  }
  await removeStoredPhotos(old, PRIVATE_BUCKET);
  return { ok: true, data: { url: privatePhotoUrl(id), width: photo.width, height: photo.height } };
}

// Nobody but the admin is ever shown these. `key` is a piece's id, or dropKey() of a drop's. `redraw` updates the page that asked; /admin/photos turns it off,
// because it moves on by itself and has a long list to reload.

/** Save the picture a link leads to (an image, or a product page's main picture) as the admin's own photo of a piece or drop. */
export async function savePrivatePhoto(key: string, link: string, redraw = true): Promise<Result<SavedPhoto>> {
  const { getAdmin } = await import("@/lib/admin");
  const admin = await getAdmin();
  if (!admin) return ADMINS_ONLY;
  if (typeof link !== "string" || link.length > 2000) return { ok: false, error: "That link is too long." };
  const got = await fetchImage(link);
  if (!got.ok) return got;
  const res = await keepPrivatePhoto(admin.id, key, got.data, link.trim());
  if (res.ok && redraw) refresh();
  return res;
}

/** The same for a picture copied from a page: `photo` is the file, `source` the link it came with, if any. */
export async function uploadPrivatePhoto(key: string, form: FormData, redraw = true): Promise<Result<SavedPhoto>> {
  const { getAdmin } = await import("@/lib/admin");
  const admin = await getAdmin();
  if (!admin) return ADMINS_ONLY;
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Paste a picture first." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "That picture is too large. Try a smaller one." };
  const res = await keepPrivatePhoto(admin.id, key, Buffer.from(await file.arrayBuffer()), sourceLink(form.get("source")));
  if (res.ok && redraw) refresh();
  return res;
}

export async function removePrivatePhoto(key: string, redraw = true): Promise<Result> {
  const { getAdmin } = await import("@/lib/admin");
  const admin = await getAdmin();
  if (!admin) return ADMINS_ONLY;
  const mine = { userId: admin.id, ...photoSubject(key) };
  const paths = await privatePaths(mine);
  await db.privatePhoto.deleteMany({ where: mine });
  await removeStoredPhotos(paths, PRIVATE_BUCKET);
  if (redraw) refresh();
  return { ok: true };
}

// ── Moderation (admins only) ───────────────────────────────────────────────

/** Show a member's photo to everyone, or delete it for good. */
export async function moderatePhoto(id: string, outcome: "approve" | "remove"): Promise<Result> {
  const { getAdmin } = await import("@/lib/admin");
  if (!(await getAdmin())) return { ok: false, error: "Admins only." };
  const photo = await db.piecePhoto.findUnique({ where: { id }, select: { path: true } });
  if (!photo) return { ok: false, error: "The member has replaced or removed that photo." };
  if (outcome === "approve") {
    await db.piecePhoto.updateMany({ where: { id }, data: { status: "APPROVED" } });
  } else {
    await db.piecePhoto.deleteMany({ where: { id } });
    await removeStoredPhotos([photo.path]);
  }
  updateTag(TAGS.brands);
  return { ok: true };
}

/**
 * Close a report. For a review report, "remove" also deletes the review text (the score stays).
 * For a fact report, "accept" just marks it done: apply the fix in lib/data/facts.ts and re-seed.
 */
export async function resolveReport(kind: "fact" | "review", id: string, outcome: "accept" | "dismiss" | "remove"): Promise<Result> {
  const { getAdmin } = await import("@/lib/admin");
  if (!(await getAdmin())) return { ok: false, error: "Admins only." };
  const status = outcome === "dismiss" ? "DISMISSED" : "DONE";
  if (kind === "fact") {
    await db.factReport.update({ where: { id }, data: { status } });
  } else {
    const report = await db.reviewReport.findUnique({ where: { id }, select: { ratingId: true } });
    if (!report) return { ok: false, error: "Report not found." };
    if (outcome === "remove") await db.brandRating.update({ where: { id: report.ratingId }, data: { review: null } });
    // Close every open report on the same review.
    await db.reviewReport.updateMany({ where: { ratingId: report.ratingId, status: "OPEN" }, data: { status } });
    updateTag(TAGS.brands);
  }
  return { ok: true };
}
