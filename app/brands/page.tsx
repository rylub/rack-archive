import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getAllBrands } from "@/lib/data/queries";
import type { BrandView } from "@/lib/data/types";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BrandCard, posterGrid } from "@/components/brands/plate";
import { Chip, PageHeader } from "@/components/app/section";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Brands — Rack Archive",
  description: "Every brand in the archive, by kind, with where it's made and how sustainable it is.",
};

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

const SORTS = {
  popular: { label: "Popular", fn: (a: BrandView, b: BrandView) => b.followers - a.followers || (b.rating ?? 0) - (a.rating ?? 0) },
  rating: { label: "Top ranked", fn: (a: BrandView, b: BrandView) => (b.rating ?? -1) - (a.rating ?? -1) || b.ratingCount - a.ratingCount },
  eco: { label: "Sustainability (est.)", fn: (a: BrandView, b: BrandView) => (b.ecoScore ?? 0) - (a.ecoScore ?? 0) || (b.rating ?? 0) - (a.rating ?? 0) },
  az: { label: "A–Z", fn: (a: BrandView, b: BrandView) => a.name.localeCompare(b.name) },
} as const;
type SortKey = keyof typeof SORTS;

/** Builds a /brands URL from the current filters with some of them changed. */
function hrefWith(current: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...patch })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/brands?${s}` : "/brands";
}

// Reads searchParams inside Suspense so the header stays in the shared shell.
async function Directory({ searchParams }: { searchParams: PageProps<"/brands">["searchParams"] }) {
  const [sp, all] = await Promise.all([searchParams, getAllBrands()]);
  const counts = new Map<string, number>();
  for (const b of all) if (b.category) counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
  const kinds = [...counts.keys()].sort();

  const category = kinds.find((c) => c.toLowerCase() === one(sp.category)?.toLowerCase());
  const tag = one(sp.tag);
  const sortParam = one(sp.sort);
  const sort: SortKey = sortParam && sortParam in SORTS ? (sortParam as SortKey) : "popular";
  const noFast = one(sp.nofast) === "1";
  const current = { category, tag, sort: sort === "popular" ? undefined : sort, nofast: noFast ? "1" : undefined };

  const brands = all
    .filter(
      (b) =>
        (!category || b.category === category) &&
        (!tag || b.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) &&
        (!noFast || !b.fastFashion),
    )
    .sort(SORTS[sort].fn);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="shelf -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip href={hrefWith(current, { category: undefined })} active={!category}>
            All <span className="font-normal">{all.length}</span>
          </Chip>
          {kinds.map((c) => (
            <Chip key={c} href={hrefWith(current, { category: c })} active={category === c}>
              {c} <span className="font-normal">{counts.get(c)}</span>
            </Chip>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-foreground/65">Sort</span>
            {(Object.keys(SORTS) as SortKey[]).map((k) => (
              <Link
                key={k}
                href={hrefWith(current, { sort: k === "popular" ? undefined : k })}
                className={cn(
                  "font-medium transition-colors",
                  sort === k ? "text-foreground underline decoration-2 underline-offset-[6px]" : "text-foreground/65 hover:text-foreground",
                )}
              >
                {SORTS[k].label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-4">
            {category !== "Fast fashion" && (
              <Link
                href={hrefWith(current, { nofast: noFast ? undefined : "1" })}
                aria-current={noFast ? "true" : undefined}
                className={cn("font-medium", noFast ? "text-foreground" : "text-foreground/65 hover:text-foreground")}
              >
                {noFast ? "✓ " : ""}Hide fast fashion
              </Link>
            )}
            <span className="tabular-nums text-foreground/65">
              {brands.length} {brands.length === 1 ? "brand" : "brands"}
            </span>
          </div>
        </div>

        {tag && (
          <p className="mt-3 text-sm text-foreground/70">
            Tagged <span className="font-medium text-foreground">{tag}</span> ·{" "}
            <Link href={hrefWith(current, { tag: undefined })} className="underline underline-offset-4">
              clear
            </Link>
          </p>
        )}
      </div>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {brands.length === 0 ? (
          <p className="py-16 text-center text-sm text-foreground/65">No brands match those filters.</p>
        ) : (
          <div className={posterGrid}>
            {brands.map((b) => (
              <BrandCard key={b.id} brand={b} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function DirectorySkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 sm:px-6">
      <div className="h-8 w-2/3 rounded-full bg-foreground/[0.05]" />
      <div className={cn(posterGrid, "mt-10")}>
        {Array.from({ length: 16 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] rounded-md bg-plate" />
        ))}
      </div>
    </div>
  );
}

export default function BrandsPage({ searchParams }: PageProps<"/brands">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Brands" subtitle="Like the ones you wear. Each shows where it's made and how sustainable it is." />
      <Suspense fallback={<DirectorySkeleton />}>
        <Directory searchParams={searchParams} />
      </Suspense>
      <Footer />
    </div>
  );
}
