import { connection } from "next/server";
import { getMemberYear } from "@/lib/data/queries";
import { ogCard, ogContentType, ogSize } from "@/lib/og";

export const alt = "A member's year in clothes on Rack Archive";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  await connection();
  const year = new Date().getUTCFullYear();
  const data = await getMemberYear(decodeURIComponent((await params).username), year);
  if (!data || data.isPrivate) return ogCard({ eyebrow: "Year in review", title: "Rack Archive" });
  const s = data.summary;
  const top = s.topPieces[0];
  return ogCard({
    eyebrow: `${year} in clothes`,
    title: data.name,
    line: [
      `${s.wears} ${s.wears === 1 ? "wear" : "wears"}`,
      `${s.ratings} brands rated`,
      top && `most worn: ${top.piece}`,
      s.topKind && `mostly ${s.topKind.toLowerCase()}`,
    ]
      .filter(Boolean)
      .join(" · "),
    plates: s.topBrands.slice(0, 4).map((b) => b.brand.split(/\s+/).map((w) => w[0]).join("").slice(0, 2)),
  });
}
