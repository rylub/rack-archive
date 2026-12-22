import Link from "next/link";
import { getAllBrands } from "@/lib/data/queries";
import { getRecommendations, getTastePicks } from "@/lib/data/viewer";
import { BrandCard, posterGrid } from "@/components/brands/plate";
import { Section } from "@/components/app/section";

/**
 * "For you": personal recommendations. Renders nothing for visitors and members
 * without likes yet (`emptyPrompt` lets a page invite them instead).
 */
export async function ForYou({
  emptyPrompt = false,
}: {
  emptyPrompt?: boolean;
}) {
  const brands = await getAllBrands();
  const [recs, tastePicks] = await Promise.all([
    getRecommendations(brands, 8),
    getTastePicks(brands, 8),
  ]);
  if (recs === null) return null;

  if (recs.length === 0) {
    if (!emptyPrompt) return null;
    return (
      <Section title="For you">
        <p className="text-sm text-foreground/55">
          Like a few brands and we&apos;ll suggest others.{" "}
          <Link
            href="/onboarding"
            className="font-medium text-foreground hover:underline"
          >
            Pick some brands
          </Link>
        </p>
      </Section>
    );
  }

  return (
    <>
      {tastePicks && tastePicks.length > 0 && (
        <Section
          title="Members with your taste love"
          aside={
            <span className="hidden sm:inline">
              From rankings that match yours
            </span>
          }
        >
          <div className={posterGrid}>
            {tastePicks.map(({ brand, from }) => (
              <div key={brand.id}>
                <BrandCard brand={brand} />
                <p className="mt-0.5 truncate text-[11px] text-foreground/40">
                  {from === 1 ? "1 similar member" : `${from} similar members`}
                </p>
              </div>
            ))}
          </div>
        </Section>
      )}
      <Section
        title="For you"
        aside={
          <span className="hidden sm:inline">
            Based on what you like and rate well
          </span>
        }
      >
        <div className={posterGrid}>
          {recs.map(({ brand, because }) => (
            <div key={brand.id} title={because}>
              <BrandCard brand={brand} />
              <p className="mt-0.5 truncate text-[11px] text-foreground/40">
                {because.replace("Because you like", "Similar to")}
              </p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
