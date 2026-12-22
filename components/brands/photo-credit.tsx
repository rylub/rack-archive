import type { StockPhoto } from "@/lib/data/stock-photos";
import { cn } from "@/lib/utils";

const link = "underline underline-offset-2 hover:text-foreground";

/** The credit an openly licensed photo needs: title, photographer, licence, and that we changed it. */
export function PhotoCredit({ photo, className }: { photo: StockPhoto; className?: string }) {
  return (
    <p className={cn("text-[11px] leading-snug text-foreground/45", className)}>
      Photo:{" "}
      <a href={photo.source} target="_blank" rel="noopener noreferrer" className={link}>
        {photo.title}
      </a>{" "}
      by {photo.by},{" "}
      <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer license" className={link}>
        {photo.license}
      </a>
      . Resized and cropped.
    </p>
  );
}
