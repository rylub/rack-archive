import Link from "next/link";
import type { BrandView } from "@/lib/data/types";
import { Plate } from "@/components/brands/plate";
import { Score } from "@/components/brands/score";
import { groupByKind } from "@/lib/rankings";

/** A member's ranked brands, one ordered list per kind (best first). The score order is the rank order. */
export function RankedLists({ items }: { items: { brand: BrandView; rating: number }[] }) {
  const lists = groupByKind(items);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {lists.map(([kind, rows]) => (
        <section key={kind} className="rounded-lg border border-border bg-surface">
          <h3 className="flex items-baseline justify-between border-b border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-foreground/70">
            {kind}
            <span className="font-normal normal-case tracking-normal text-foreground/65">{rows.length} ranked</span>
          </h3>
          <ol className="divide-y divide-border">
            {rows.map(({ brand, rating }, i) => (
              <li key={brand.id}>
                <Link href={`/brands/${brand.slug}`} className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-foreground/[0.03]">
                  <span className="w-5 text-xs tabular-nums text-foreground/65">{i + 1}</span>
                  <Plate name={brand.name} size="xs" className="aspect-[2/3] w-7 rounded-sm [&>span]:!text-[10px]" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{brand.name}</span>
                  <Score value={rating} size="sm" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
