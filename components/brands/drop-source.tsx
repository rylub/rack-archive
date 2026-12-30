import { sourceDate } from "@/lib/data/fact-sources";
import type { DropView } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/** Links a drop to the page its date comes from. */
export function DropSource({ drop, className }: { drop: DropView; className?: string }) {
  return (
    <span className={cn("block text-[11px] text-foreground/70", className)}>
      Source:{" "}
      <a
        href={drop.link}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="relative underline decoration-foreground/30 underline-offset-2 hover:text-foreground"
      >
        {drop.sourceName}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>{" "}
      · checked {sourceDate(drop.checkedAt)}
    </span>
  );
}
