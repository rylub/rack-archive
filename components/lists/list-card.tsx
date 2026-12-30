import Link from "next/link";
import { Plate } from "@/components/brands/plate";
import type { ListSummary } from "@/lib/data/types";

/** A list in an index: overlapping posters, then the title and who made it. */
export function ListCard({ list, showOwner = true }: { list: ListSummary; showOwner?: boolean }) {
  const slots = Array.from({ length: 4 }, (_, i) => list.brands[i]);
  return (
    <article className="group rounded-lg border border-border bg-surface p-3">
      <Link href={`/lists/${list.id}`} className="block">
        <div className="flex">
          {slots.map((b, i) =>
            b ? (
              <Plate
                key={b.id}
                name={b.name}
                size="xs"
                className="aspect-[2/3] w-1/4 rounded-md shadow-[2px_0_6px_rgb(0_0_0/0.12)] ring-1 ring-border"
              />
            ) : (
              <div key={`empty-${i}`} className="aspect-[2/3] w-1/4 rounded-md border border-dashed border-border" />
            ),
          )}
        </div>
        <h3 className="mt-3 truncate text-sm font-semibold transition-opacity group-hover:opacity-70">{list.title}</h3>
      </Link>
      <p className="mt-0.5 text-xs text-foreground/65">
        {list.count} {list.count === 1 ? "brand" : "brands"}
        {showOwner && (
          <>
            {" · "}
            <Link href={`/members/${list.owner.username}`} className="hover:underline">
              {list.owner.name}
            </Link>
          </>
        )}
      </p>
    </article>
  );
}
