import Link from "next/link";
import { initials, Plate } from "@/components/brands/plate";
import { StarRating } from "@/components/ui/star-rating";
import { Score } from "@/components/brands/score";
import type { FeedItem } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { ago } from "@/lib/format";

export { ago };

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-plate text-[11px] font-semibold text-foreground/70",
        className,
      )}
    >
      {initials(name) || "·"}
    </span>
  );
}

const brandLink = "font-medium text-foreground hover:underline";

/** One activity row: who, what, which brand, with a small poster on the right. */
export function FeedLine({ item }: { item: FeedItem }) {
  const brand = item.kind === "list" ? null : item.brand;
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Link href={`/members/${item.member.username}`} tabIndex={-1}>
        <Avatar name={item.member.name} />
      </Link>
      <div className="min-w-0 flex-1 text-sm">
        <p className="leading-snug text-foreground/70">
          <Link href={`/members/${item.member.username}`} className="font-semibold text-foreground hover:underline">
            {item.member.name}
          </Link>{" "}
          {item.kind === "verdict" && (
            <>
              {item.review ? "reviewed" : "ranked"}{" "}
              <Link href={`/brands/${item.brand.slug}`} className={brandLink}>
                {item.brand.name}
              </Link>
            </>
          )}
          {item.kind === "kept" && (
            <>
              liked{" "}
              <Link href={`/brands/${item.brand.slug}`} className={brandLink}>
                {item.brand.name}
              </Link>
            </>
          )}
          {item.kind === "piece" && (
            <>
              owns the {item.piece} from{" "}
              <Link href={`/brands/${item.brand.slug}`} className={brandLink}>
                {item.brand.name}
              </Link>
            </>
          )}
          {item.kind === "wore" && (
            <>
              wore the{" "}
              <Link href={`/pieces/${item.piece.id}`} className={brandLink}>
                {item.piece.name}
              </Link>{" "}
              from{" "}
              <Link href={`/brands/${item.brand.slug}`} className={brandLink}>
                {item.brand.name}
              </Link>
            </>
          )}
          {item.kind === "list" && (
            <>
              made a list,{" "}
              <Link href={`/lists/${item.list.id}`} className={brandLink}>
                {item.list.title}
              </Link>{" "}
              ({item.list.count})
            </>
          )}
          <span className="ml-1.5 text-xs text-foreground/65">{ago(item.at)}</span>
        </p>
        {item.kind === "verdict" && <Score value={item.rating} size="sm" className="mt-1" />}
        {item.kind === "piece" && item.rating !== null && <StarRating value={item.rating} readonly size="sm" className="mt-1 text-foreground/70" />}
        {item.kind === "verdict" && item.review && (
          <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-foreground/70">{item.review}</p>
        )}
        {item.kind === "list" && (
          <p className="mt-0.5 truncate text-xs text-foreground/65">{item.list.brands.map((b) => b.name).join(", ")}</p>
        )}
      </div>
      {brand && (
        <Link href={`/brands/${brand.slug}`} tabIndex={-1} aria-hidden className="shrink-0">
          <Plate name={brand.name} size="xs" className="aspect-[2/3] w-9 rounded ring-1 ring-border [&>span]:!text-xs" />
        </Link>
      )}
    </li>
  );
}
