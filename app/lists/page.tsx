import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getPublicLists } from "@/lib/data/queries";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ListCard } from "@/components/lists/list-card";
import { PageHeader } from "@/components/app/section";

export const metadata: Metadata = {
  title: "Lists — Rack Archive",
  description: "Brands gathered and ranked by the members.",
};

async function Lists() {
  const lists = await getPublicLists({ limit: 36 });
  if (lists.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-foreground/50">
        No lists yet. Start one from{" "}
        <Link href="/collection#lists" className="font-medium text-foreground underline underline-offset-4">
          your collection
        </Link>
        , or from any brand&rsquo;s page.
      </p>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {lists.map((l) => (
        <ListCard key={l.id} list={l} />
      ))}
    </div>
  );
}

function ListsSkeleton() {
  return (
    <div className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-48 rounded-lg border border-border bg-surface" />
      ))}
    </div>
  );
}

export default function ListsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Lists" subtitle="Brands gathered and ranked by the members: first pieces, quiet tailoring, worth the wait." />
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <Suspense fallback={<ListsSkeleton />}>
          <Lists />
        </Suspense>
      </section>
      <Footer />
    </div>
  );
}
