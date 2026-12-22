import { Suspense } from "react";
import Link from "next/link";
import { getAllBrands, getPopularBrands, getRecentlyLogged, getUpcomingDrops } from "@/lib/data/queries";
import { getFeed, getViewerStats } from "@/lib/data/viewer";
import { HomeView } from "@/components/home/home-view";
import { ForYou } from "@/components/home/for-you";
import { Section, Stats } from "@/components/app/section";
import { FeedLine } from "@/components/feed/feed-line";
import { StreakBar } from "@/components/wardrobe/streak-bar";

// Signed-in members see their numbers first. Visitors get nothing here.
async function You() {
  const stats = await getViewerStats();
  if (!stats) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 md:pt-8">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">Welcome back, {stats.name}</h1>
        <Link href="/collection" className="text-xs font-medium text-foreground/55 hover:text-foreground">
          Your collection
        </Link>
      </div>
      <Stats
        items={[
          { label: "Brands liked", value: stats.liked, href: "/collection" },
          { label: "Pieces owned", value: stats.owned, href: "/collection#pieces" },
          { label: "Lists", value: stats.lists, href: "/collection#lists" },
          { label: "Avg score", value: stats.avgRating?.toFixed(1) ?? "–", href: "/collection#ratings" },
        ]}
      />
      {stats.owned > 0 && <StreakBar streak={stats.streak} />}
    </section>
  );
}

// The latest from members the viewer follows.
async function Friends() {
  const feed = await getFeed(6);
  if (!feed) return null;
  return (
    <Section title="From friends" href="/feed" more="Feed">
      {feed.items.length === 0 ? (
        <p className="text-sm text-foreground/55">
          {feed.followingCount === 0
            ? "Follow members whose taste you trust and their ratings will show up here."
            : "Nothing new from the members you follow."}{" "}
          <Link href="/feed" className="font-medium text-foreground hover:underline">
            Find members
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {feed.items.map((item) => (
            <FeedLine key={item.id} item={item} />
          ))}
        </ul>
      )}
    </Section>
  );
}

export default async function HomePage() {
  const [brands, popular, logged, upcoming] = await Promise.all([
    getAllBrands(),
    getPopularBrands(16),
    getRecentlyLogged(9),
    getUpcomingDrops(6),
  ]);
  const topRated = brands
    .filter((b) => b.rating !== null)
    .sort((a, b) => b.rating! - a.rating! || b.ratingCount - a.ratingCount)
    .slice(0, 6);
  const counts = new Map<string, number>();
  for (const b of brands) if (b.category) counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
  const kinds = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <HomeView
      popular={popular}
      topRated={topRated}
      logged={logged}
      upcoming={upcoming}
      kinds={kinds}
      you={
        <Suspense fallback={null}>
          <You />
        </Suspense>
      }
      friends={
        <Suspense fallback={null}>
          <Friends />
        </Suspense>
      }
      forYou={
        <Suspense fallback={null}>
          <ForYou />
        </Suspense>
      }
    />
  );
}
