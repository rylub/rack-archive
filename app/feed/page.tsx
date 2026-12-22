import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFeed, getSuggestedMembers } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader, Section } from "@/components/app/section";
import { Avatar, FeedLine } from "@/components/feed/feed-line";

export const metadata: Metadata = { title: "Feed — Rack Archive" };

async function Suggestions({ title, hideWhenEmpty = false }: { title: string; hideWhenEmpty?: boolean }) {
  const members = await getSuggestedMembers();
  if (members.length === 0) {
    if (hideWhenEmpty) return null;
    return (
      <Section title={title}>
        <p className="text-sm text-foreground/50">No members have written reviews yet. Be the first: rate a brand and add a review.</p>
      </Section>
    );
  }
  return (
    <Section title={title}>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <li key={m.username}>
            <Link
              href={`/members/${m.username}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-foreground/30"
            >
              <Avatar name={m.name} className="h-10 w-10 text-xs" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{m.name}</span>
                <span className="block truncate text-xs text-foreground/50">
                  {m.bio ?? `${m.verdicts} ${m.verdicts === 1 ? "ranking" : "rankings"} · ${m.kept} ${m.kept === 1 ? "like" : "likes"}`}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

async function Feed() {
  const feed = await getFeed();
  if (!feed) redirect("/sign-in");

  if (feed.followingCount === 0) {
    return (
      <>
        <Section title="From friends">
          <p className="text-sm text-foreground/60">
            Follow members whose taste you trust, and what they rate, like and own will show up here.
          </p>
        </Section>
        <Suspense fallback={null}>
          <Suggestions title="Members to follow" />
        </Suspense>
      </>
    );
  }

  return (
    <>
      <Section title={`From the ${feed.followingCount} ${feed.followingCount === 1 ? "member" : "members"} you follow`}>
        {feed.items.length === 0 ? (
          <p className="text-sm text-foreground/50">Nothing logged yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {feed.items.map((item) => (
              <FeedLine key={item.id} item={item} />
            ))}
          </ul>
        )}
      </Section>
      <Suspense fallback={null}>
        <Suggestions title="More members to follow" hideWhenEmpty />
      </Suspense>
    </>
  );
}

function FeedSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 sm:px-6">
      <div className="h-72 rounded-lg border border-border bg-surface" />
    </div>
  );
}

export default function FeedPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Feed" subtitle="What the members you follow are ranking, liking and owning." />
      <Suspense fallback={<FeedSkeleton />}>
        <Feed />
      </Suspense>
      <Footer />
    </div>
  );
}
