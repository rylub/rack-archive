import { getMemberProfile } from "@/lib/data/queries";
import { featuredKind, topLine } from "@/lib/rankings";
import { ogCard, ogContentType, ogSize } from "@/lib/og";

export const alt = "A member's brand rankings on Rack Archive";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const m = await getMemberProfile(decodeURIComponent((await params).username));
  if (!m || m.isPrivate) return ogCard({ eyebrow: "Rankings", title: "Rack Archive" });
  const top = featuredKind(m.verdicts);
  if (!top) return ogCard({ eyebrow: "Rankings", title: m.name, line: "Hasn't ranked any brands yet" });
  const [kind, rows] = top;
  return ogCard({
    eyebrow: `${m.name}'s top ${kind.toLowerCase()}`,
    title: rows[0].brand.name,
    line: topLine(rows, 4),
    plates: rows.slice(0, 4).map((r) => r.brand.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2)),
  });
}
