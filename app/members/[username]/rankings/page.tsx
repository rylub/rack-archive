import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMemberProfile } from "@/lib/data/queries";
import { getFollowState } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { RankedLists } from "@/components/brands/ranked-lists";
import { ShareButton } from "@/components/ui/share-button";
import { featuredKind, topLine } from "@/lib/rankings";

export async function generateMetadata({ params }: PageProps<"/members/[username]/rankings">): Promise<Metadata> {
  const m = await getMemberProfile(decodeURIComponent((await params).username));
  if (!m || m.isPrivate) return { title: "Rankings — Rack Archive", robots: { index: false } };
  const top = featuredKind(m.verdicts);
  return {
    title: `${m.name}'s brand rankings — Rack Archive`,
    description: top ? `${m.name}'s top ${top[0].toLowerCase()}: ${topLine(top[1])}` : `${m.name} hasn't ranked any brands yet.`,
  };
}

async function Rankings({ params }: { params: PageProps<"/members/[username]/rankings">["params"] }) {
  const m = await getMemberProfile(decodeURIComponent((await params).username));
  if (!m) notFound();
  if (m.isPrivate && !(await getFollowState(m.username)).self) notFound();

  return (
    <>
      <header className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/65">Rankings</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{m.name}&apos;s brand rankings</h1>
          <ShareButton title={`${m.name}'s brand rankings — Rack Archive`} />
        </div>
        <p className="mt-1 text-sm text-foreground/70">
          Brands ranked against each other within their kind. Scores are relative to this member&apos;s own picks.{" "}
          <Link href={`/members/${m.username}`} className="font-medium text-foreground hover:underline">
            Full profile
          </Link>
        </p>
      </header>
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        {m.verdicts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-6 py-12 text-center text-sm text-foreground/70">
            {m.name} hasn&apos;t ranked any brands yet.
          </p>
        ) : (
          <RankedLists items={m.verdicts} />
        )}
      </section>
    </>
  );
}

export default function RankingsPage({ params }: PageProps<"/members/[username]/rankings">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <Suspense fallback={<div className="mx-auto h-64 max-w-7xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <Rankings params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
