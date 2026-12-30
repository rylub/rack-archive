import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/layout/doc-page";
import { PhotoCredit } from "@/components/brands/photo-credit";
import { STOCK_PHOTOS } from "@/lib/data/stock-photos";

export const metadata: Metadata = { title: "Photo credits — Rack Archive" };

export default function PhotoCredits() {
  const photos = Object.entries(STOCK_PHOTOS);
  return (
    <DocPage title="Photo credits" updated="22 December 2026">
      <p>
        These photos were shared by their photographers under open licences. They show the kind of piece listed and may differ in
        colour or year. None of the photographers or brands endorse Rack Archive. Our resized and cropped copies are available
        under the same licence as the original.
      </p>
      <ul>
        {photos.map(([id, photo]) => (
          <li key={id}>
            <Link href={`/pieces/${id}`} className="inline-block py-1 underline underline-offset-2">
              View piece
            </Link>
            <PhotoCredit photo={photo} className="!mt-0.5 text-xs text-foreground/70" />
          </li>
        ))}
      </ul>
    </DocPage>
  );
}
