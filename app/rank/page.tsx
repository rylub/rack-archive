import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAllBrands } from "@/lib/data/queries";
import { getViewerArchive } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader } from "@/components/app/section";
import { RankQueue } from "@/components/rank/rank-queue";

export const metadata: Metadata = { title: "Rank your brands — Rack Archive", robots: { index: false } };

// Member-specific: brands you've liked but not ranked yet, grouped by kind so comparisons stay in one kind.
async function Queue() {
  const archive = await getAllBrands().then(getViewerArchive);
  if (!archive) redirect("/sign-in");
  const ranked = new Set(archive.ratings.map((r) => r.brand.id));
  const items = archive.following
    .filter((b) => !ranked.has(b.id))
    .sort((a, b) => (a.category ?? "~").localeCompare(b.category ?? "~") || a.name.localeCompare(b.name))
    .map((b) => ({ slug: b.slug, name: b.name, category: b.category }));

  // With nothing left the queue shows its own end screen; redirecting would cut off the last result.
  return (
    <section className="mx-auto max-w-xl px-4 pb-12 sm:px-6">
      <RankQueue items={items} />
    </section>
  );
}

export default function RankPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Rank your brands" subtitle="Compare the brands you like against each other. It takes a few taps each." />
      <p className="mx-auto -mt-4 mb-6 max-w-xl px-4 text-sm text-foreground/55 sm:px-6">
        Know your order already? <Link href="/rank/import" className="font-medium text-foreground underline-offset-4 hover:underline">Paste a list instead</Link>.
      </p>
      <Suspense fallback={<div className="mx-auto h-64 max-w-xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <Queue />
      </Suspense>
      <Footer />
    </div>
  );
}
