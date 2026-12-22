import { getList } from "@/lib/data/queries";
import { initials } from "@/components/brands/plate";
import { ogCard, ogContentType, ogSize } from "@/lib/og";

export const alt = "A list in Rack Archive";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const list = await getList((await params).id);
  // A private member's list never leaks into a preview.
  if (!list || list.ownerPrivate) return ogCard({ eyebrow: "Rack Archive", title: "A members' list" });
  return ogCard({
    eyebrow: `A list by ${list.owner.name}`,
    title: list.title,
    line: list.note ?? `${list.count} ${list.count === 1 ? "house" : "houses"}`,
    plates: list.brands.map((b) => initials(b.name)),
  });
}
