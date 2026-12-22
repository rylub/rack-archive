// Seeds the brand catalogue, tags and drops. Idempotent: safe to re-run.
// Run with: npm run db:seed   (Node strips the TypeScript types natively)

import { config } from "dotenv";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type PriceRange, type DropType } from "@prisma/client";
import { SEED_BRANDS, SEED_DROPS } from "../lib/data/seed.ts";
import { ONBOARDING_BRANDS } from "../lib/data/onboarding-brands.ts";
import { PROFILES, RETIRED_BRAND_IDS } from "../lib/data/profiles.ts";
import { FACTS, FAST_FASHION } from "../lib/data/facts.ts";
import { CATALOGUE } from "../lib/data/catalogue.ts";

// Stable ids for catalogue pieces, so re-seeding keeps members' own/want marks.
const pieceId = (brandId: string, name: string) =>
  `cat-${brandId}-${name.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase()}`;

config({ path: ".env.local", quiet: true });

const pool = new pg.Pool({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
const db = new PrismaClient({ adapter: new PrismaPg(pool) });

const PRICE: Record<string, PriceRange> = { Budget: "BUDGET", Mid: "MID", Premium: "PREMIUM", Luxury: "LUXURY" };

async function main() {
  // Launch profiles (with community baselines) win; editorial profiles fill the rest.
  const launch = new Map(SEED_BRANDS.map((b) => [b.id, b]));
  const profiles = new Map<string, { origin: string; priceRange: string; description: string; tags: string[] }>(
    Object.entries(PROFILES)
  );
  for (const b of SEED_BRANDS) profiles.set(b.id, b);
  const all = new Map<string, { id: string; slug: string; name: string; category: string }>();
  for (const b of ONBOARDING_BRANDS) all.set(b.id, { id: b.id, slug: b.slug, name: b.name, category: b.category });
  for (const b of SEED_BRANDS) all.set(b.id, { id: b.id, slug: b.slug, name: b.name, category: b.category });

  for (const b of all.values()) {
    const p = profiles.get(b.id);
    const l = launch.get(b.id);
    const data = {
      slug: b.slug,
      name: b.name,
      category: b.category,
      description: p?.description ?? null,
      origin: p?.origin ?? null,
      priceRange: p ? PRICE[p.priceRange] : null,
      seedRating: l?.rating ?? 0,
      seedRatingCount: l?.ratingCount ?? 0,
      seedFollowers: l?.followers ?? 0,
      fastFashion: FAST_FASHION.has(b.id),
      madeIn: FACTS[b.id]?.madeIn ?? null,
      ecoScore: FACTS[b.id]?.eco ?? null,
      ecoNote: FACTS[b.id]?.note ?? null,
    };
    await db.brand.upsert({ where: { id: b.id }, create: { id: b.id, ...data }, update: data });
  }

  await db.$transaction([
    db.brandTag.deleteMany({ where: { brandId: { in: [...profiles.keys()] } } }),
    db.brandTag.createMany({
      data: [...profiles].flatMap(([brandId, p]) => p.tags.map((name) => ({ brandId, name }))),
    }),
    // Duplicates merged away. Only removed while nothing references them.
    db.brand.deleteMany({
      where: {
        id: { in: RETIRED_BRAND_IDS },
        users: { none: {} },
        ratings: { none: {} },
        pieces: { none: {} },
        drops: { none: {} },
      },
    }),
    db.drop.deleteMany({ where: { id: { in: SEED_DROPS.map((d) => d.id) } } }),
    db.drop.createMany({
      data: SEED_DROPS.map((d) => ({
        id: d.id,
        brandId: d.brandId,
        name: d.name,
        date: new Date(`${d.date}T00:00:00Z`),
        type: d.type.toUpperCase() as DropType,
      })),
    }),
  ]);

  // Signature pieces. Upserted by stable id; dropped ones go only if nobody marked them.
  const wanted = new Set<string>();
  for (const [brandId, list] of Object.entries(CATALOGUE)) {
    if (!all.has(brandId)) continue;
    for (const [i, entry] of list.entries()) {
      const [name, category] = entry.split("|");
      const id = pieceId(brandId, name);
      wanted.add(id);
      const data = { name, category, brandId, position: i };
      await db.piece.upsert({ where: { id }, create: { id, ...data }, update: data });
    }
  }
  await db.piece.deleteMany({
    where: { id: { startsWith: "cat-", notIn: [...wanted] }, createdById: null, users: { none: {} }, ratings: { none: {} } },
  });

  const [brands, tags, drops, pieces, faced] = await Promise.all([
    db.brand.count(),
    db.brandTag.count(),
    db.drop.count(),
    db.piece.count({ where: { createdById: null } }),
    db.brand.count({ where: { ecoScore: { not: null } } }),
  ]);
  console.log(
    `Seeded ${brands} brands (${profiles.size} with profiles, ${faced} with facts), ${tags} tags, ${drops} drops, ${pieces} catalogue pieces.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
    await pool.end();
  });
