import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { getAllBrands, getFitReport, getSimilarBrands } from "@/lib/data/queries";
import type { BrandView } from "@/lib/data/types";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Chip, PageHeader, Section } from "@/components/app/section";
import { Plate } from "@/components/brands/plate";
import { fitSummary } from "@/lib/fit";

export const metadata: Metadata = {
  title: "Compare brands — Rack Archive",
  description: "Put brands side by side: where they're made, sustainability, ratings and fit.",
};

const MAX = 3;
const ECO = ["", "Poor", "Weak", "Fair", "Good", "Leading"];

function href(slugs: string[]) {
  return slugs.length ? `/compare?b=${slugs.map(encodeURIComponent).join(",")}` : "/compare";
}

async function Comparison({ searchParams }: { searchParams: PageProps<"/compare">["searchParams"] }) {
  const [sp, all] = await Promise.all([searchParams, getAllBrands()]);
  const raw = Array.isArray(sp.b) ? sp.b.join(",") : (sp.b ?? "");
  const bySlug = new Map(all.map((b) => [b.slug, b]));
  const picked = [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))]
    .map((s) => bySlug.get(s))
    .filter((b): b is BrandView => !!b)
    .slice(0, MAX);
  const slugs = picked.map((b) => b.slug);
  const [fits, suggestions] = await Promise.all([
    Promise.all(picked.map((b) => getFitReport(b.id))),
    picked[0]
      ? getSimilarBrands(picked[0], 8)
      : Promise.resolve([...all].sort((a, b) => b.followers - a.followers).slice(0, 8)),
  ]);
  const add = suggestions.filter((b) => !slugs.includes(b.slug));

  const rows: [string, (b: BrandView, i: number) => React.ReactNode][] = [
    ["Kind", (b) => b.category ?? "–"],
    ["Price", (b) => b.priceRange ?? "–"],
    ["From", (b) => b.origin ?? "–"],
    ["Made in (est.)", (b) => b.madeIn ?? "–"],
    ["Fast fashion", (b) => (b.fastFashion ? "Yes" : "No")],
    ["Sustainability (est.)", (b) => (b.ecoScore ? `${b.ecoScore}/5 · ${ECO[b.ecoScore]}` : "–")],
    ["Member score (of 10)", (b) => (b.rating !== null ? `${b.rating.toFixed(1)} (${b.ratingCount.toLocaleString()})` : "Not ranked yet")],
    ["Likes", (b) => b.followers.toLocaleString()],
    ["Fit, from owners", (_b, i) => fitSummary(fits[i]) ?? "No reports yet"],
  ];

  return (
    <>
      {picked.length === 0 ? (
        <p className="mx-auto max-w-7xl px-4 text-sm text-foreground/55 sm:px-6">Pick up to {MAX} brands to put side by side.</p>
      ) : (
        <section className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 overflow-hidden rounded-lg border border-border bg-surface text-sm">
            <thead>
              <tr>
                <th className="w-40 border-b border-border p-3" />
                {picked.map((b) => (
                  <th key={b.id} className="border-b border-l border-border p-3 text-left align-top font-normal">
                    <div className="flex items-start gap-3">
                      <Plate name={b.name} size="xs" className="aspect-[2/3] w-10 shrink-0 rounded ring-1 ring-border [&>span]:!text-sm" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/brands/${b.slug}`} className="font-semibold hover:underline">
                          {b.name}
                        </Link>
                      </div>
                      <Link href={href(slugs.filter((s) => s !== b.slug))} aria-label={`Remove ${b.name}`} className="text-foreground/40 hover:text-foreground">
                        <X className="h-4 w-4" />
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <th scope="row" className="border-b border-border p-3 text-left text-xs font-semibold text-foreground/55">
                    {label}
                  </th>
                  {picked.map((b, i) => (
                    <td key={b.id} className="border-b border-l border-border p-3 align-top">
                      {cell(b, i)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-foreground/45">&ldquo;est.&rdquo; values are Rack Archive estimates from public information, not certifications.</p>
        </section>
      )}

      {picked.length < MAX && add.length > 0 && (
        <Section title={picked.length ? "Add another" : "Start with"}>
          <div className="flex flex-wrap gap-2">
            {add.map((b) => (
              <Chip key={b.id} href={href([...slugs, b.slug])}>
                + {b.name}
              </Chip>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Compare brands" subtitle="Side by side: where they're made, sustainability, ratings and fit." />
      <Suspense fallback={<div className="mx-auto h-64 max-w-7xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <Comparison searchParams={searchParams} />
      </Suspense>
      <Footer />
    </div>
  );
}
