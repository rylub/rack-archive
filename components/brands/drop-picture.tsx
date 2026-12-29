import { Suspense } from "react";
import { PieceImage } from "@/components/brands/piece-image";
import { getPrivateDropPhotos } from "@/lib/data/private-photos";
import type { DropView } from "@/lib/data/types";

type Props = { drop: DropView; className?: string };

async function Mine({ drop, className }: Props) {
  const photo = (await getPrivateDropPhotos())?.[drop.id];
  return <PieceImage photo={photo} name={photo ? `${drop.name}, private photo` : drop.brandName} sizes="64px" className={className} />;
}

/** The brand's plate, or the admin's own picture of the drop. Only that admin is ever sent it. */
export function DropPicture(props: Props) {
  return (
    <Suspense fallback={<PieceImage photo={null} name={props.drop.brandName} sizes="64px" className={props.className} />}>
      <Mine {...props} />
    </Suspense>
  );
}
