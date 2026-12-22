import { getBrand, getBrandSlugs } from "@/lib/data/queries";
import { initials } from "@/components/brands/plate";
import { ogCard, ogContentType, ogSize } from "@/lib/og";

export const alt = "A house in Rack Archive";
export const size = ogSize;
export const contentType = ogContentType;

export async function generateStaticParams() {
  return (await getBrandSlugs()).map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const brand = await getBrand((await params).slug);
  if (!brand) return ogCard({ eyebrow: "Rack Archive", title: "Not in the archive" });
  const rating = brand.rating !== null ? `${brand.rating.toFixed(1)}/10 from the members` : null;
  return ogCard({
    eyebrow: [brand.category, brand.origin].filter(Boolean).join(" · ") || "A house",
    title: brand.name,
    line: rating ?? brand.description,
    plates: [initials(brand.name)],
  });
}
