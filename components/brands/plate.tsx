import Link from "next/link";
import { Heart } from "lucide-react";
import { Score } from "@/components/brands/score";
import type { BrandView } from "@/lib/data/types";
import { cn } from "@/lib/utils";

// Connecting words that don't belong in a monogram ("Comme des Garçons" → "CG").
const CONNECTORS = new Set(["de", "des", "du", "la", "le", "of", "the", "and", "x", "et"]);

export function initials(name: string) {
  const letters = name
    .normalize("NFD")
    .replace(/[^A-Za-z\s.]/g, "")
    .split(/[\s.]+/)
    .filter((w) => w && !CONNECTORS.has(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  // Names that are mostly numbers ("3x1") have no initials left: show the start of the name.
  return letters || name.trim().slice(0, 3);
}

/** A stable tone (0–4) per name, so neighbouring posters differ a little. */
function tone(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5;
}

/**
 * Poster plate: a tonal panel carrying the brand's monogram.
 * Stands in for imagery until brands have real photography.
 */
export function Plate({
  name,
  className,
  size = "md",
}: {
  name: string;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const fontSize = { xs: "1.5rem", sm: "2.5rem", md: "3.25rem", lg: "clamp(5rem, 12vw, 8rem)" }[size];
  return (
    <div
      className={cn("relative flex items-center justify-center overflow-hidden bg-plate", className)}
      style={{ backgroundColor: `var(--tone-${tone(name)})` }}
    >
      {/* Faint on purpose: decoration only, since the brand's name is always written beside it. */}
      <span
        aria-hidden
        data-monogram
        className="select-none font-serif font-normal italic leading-none text-foreground/25"
        style={{ fontSize }}
      >
        {initials(name)}
      </span>
    </div>
  );
}

/**
 * Poster tile for dense grids: monogram plate, then the name and one line of meta.
 * `mine` shows the member's own rating (and like) instead of the community average.
 */
export function BrandCard({
  brand,
  mine,
  className,
}: {
  brand: BrandView;
  mine?: { rating?: number | null; liked?: boolean };
  className?: string;
}) {
  const rating = mine ? (mine.rating ?? null) : brand.rating;
  return (
    <Link href={`/brands/${brand.slug}`} className={cn("group block min-w-0", className)} title={brand.name}>
      <div className="relative overflow-hidden rounded-md ring-1 ring-border transition group-hover:ring-2 group-hover:ring-foreground/40">
        <Plate name={brand.name} className="aspect-[2/3] w-full" />
        {brand.fastFashion && (
          <span className="absolute left-1.5 top-1.5 rounded-sm bg-background/85 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-foreground/70">
            Fast fashion
          </span>
        )}
      </div>
      <p className="mt-2 truncate text-[13px] font-medium leading-tight">{brand.name}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-foreground/65">
        {rating !== null ? (
          <Score value={rating} size="sm" className="h-5 min-w-6 rounded-md px-1 text-[11px]" />
        ) : mine ? (
          <span>Not ranked</span>
        ) : null}
        {mine?.liked && <Heart className="h-3 w-3 fill-current" aria-label="Liked" />}
        {!mine && brand.category && <span className="truncate">{rating !== null ? "· " : ""}{brand.category}</span>}
      </p>
    </Link>
  );
}

/** Responsive dense grid for poster tiles. */
export const posterGrid = "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8";

/** One horizontally scrolling row of posters (phones), a grid row from md up. */
export function PosterShelf({ brands, count = 8 }: { brands: BrandView[]; count?: number }) {
  return (
    <div className="shelf -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 md:grid-cols-6 lg:grid-cols-8">
      {brands.slice(0, count).map((b) => (
        <BrandCard key={b.id} brand={b} className="w-[28vw] shrink-0 snap-start sm:w-auto" />
      ))}
    </div>
  );
}
