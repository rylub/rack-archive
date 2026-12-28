import Image from "next/image";
import { Plate } from "@/components/brands/plate";
import { isPrivatePhoto } from "@/lib/photo-url";
import { cn } from "@/lib/utils";

/** A photo of a piece, or the monogram plate until there is one. */
export function PieceImage({
  photo,
  name,
  sizes,
  plate = "xs",
  className,
  style,
}: {
  photo: string | null | undefined;
  name: string;
  /** How wide it shows, so the browser downloads a sensible size. */
  sizes: string;
  plate?: "xs" | "sm" | "md" | "lg";
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!photo) return <Plate name={name} size={plate} className={className} />;
  return (
    <div className={cn("relative overflow-hidden bg-plate", className)} style={style}>
      {/* The image optimizer keeps copies anyone could request, so private photos must skip it. */}
      <Image src={photo} alt={name} fill sizes={sizes} unoptimized={isPrivatePhoto(photo)} className="object-cover" />
    </div>
  );
}
