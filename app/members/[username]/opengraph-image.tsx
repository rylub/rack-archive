import { getMemberProfile } from "@/lib/data/queries";
import { initials } from "@/components/brands/plate";
import { ogCard, ogContentType, ogSize } from "@/lib/og";

export const alt = "A member's archive in Rack Archive";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const member = await getMemberProfile(decodeURIComponent((await params).username));
  if (!member) return ogCard({ eyebrow: "Rack Archive", title: "Not in the archive" });
  if (member.isPrivate) return ogCard({ eyebrow: "A private profile", title: member.name });
  const k = member.kept.length;
  const v = member.verdicts.length;
  return ogCard({
    eyebrow: "On Rack Archive",
    title: member.name,
    line: member.bio ?? `${k} ${k === 1 ? "brand" : "brands"} liked · ${v} ${v === 1 ? "rating" : "ratings"}`,
    plates: member.kept.slice(0, 4).map((b) => initials(b.name)),
  });
}
