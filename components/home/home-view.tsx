import Link from "next/link";
import { Suspense } from "react";
import { Show } from "@clerk/nextjs";
import type { BrandView, DropView } from "@/lib/data/types";
import type { LoggedItem } from "@/lib/data/queries";
import { Navbar } from "@/components/layout/navbar";
import { AskArchive } from "@/components/layout/ask-archive";
import { Footer } from "@/components/layout/footer";
import { BrandCard, Plate, posterGrid } from "@/components/brands/plate";
import {
  Chip,
  Section,
  primaryBtn,
  secondaryBtn,
} from "@/components/app/section";
import { Score } from "@/components/brands/score";
import { Avatar } from "@/components/feed/feed-line";
import { dayMonth, longDate } from "@/lib/format";

export type HomeData = {
  popular: { weekly: boolean; brands: BrandView[] };
  topRated: BrandView[];
  logged: LoggedItem[];
  upcoming: DropView[];
  kinds: { name: string; count: number }[];
  /** Member-only blocks, streamed in: stats row, friends' activity, recommendations. */
  you: React.ReactNode;
  friends: React.ReactNode;
  forYou: React.ReactNode;
};

/** For visitors: what this is, in two lines, beside a stack of posters. */
function Welcome({ brands }: { brands: BrandView[] }) {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-4 pt-8 sm:px-6 md:grid-cols-2 md:pt-12">
      <div>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          Rank the brands you wear.
          <br />
          Keep track of the pieces you own.
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-foreground/70">
          Like a film diary, for clothes. Rank brands against each other,
          see where each one is made and how sustainable it is, and mark the
          pieces you own or want.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/onboarding" className={primaryBtn}>
            Start your collection
          </Link>
          <Link href="/brands" className={secondaryBtn}>
            Browse brands
          </Link>
        </div>
      </div>
      <div className="flex justify-center md:justify-end" aria-hidden>
        {brands.slice(0, 5).map((b) => (
          <Plate
            key={b.id}
            name={b.name}
            size="sm"
            className="-ml-6 aspect-[2/3] w-24 rounded-md shadow-[0_8px_24px_rgb(0_0_0/0.12)] ring-1 ring-border first:ml-0 sm:w-28"
          />
        ))}
      </div>
    </section>
  );
}

function Logged({ items }: { items: LoggedItem[] }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-foreground/65">
        Nothing ranked yet. Rank a brand and it will show here.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((r) => (
        <li
          key={r.id}
          className="flex gap-3 rounded-lg border border-border bg-surface p-3"
        >
          <Link href={`/brands/${r.brand.slug}`} tabIndex={-1} aria-hidden className="shrink-0">
            <Plate
              name={r.brand.name}
              size="xs"
              className="aspect-[2/3] w-14 rounded-md ring-1 ring-border"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              href={`/brands/${r.brand.slug}`}
              className="block truncate text-sm font-semibold hover:underline"
            >
              {r.brand.name}
            </Link>
            <Score value={r.rating} size="sm" className="mt-1" />
            {r.review && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground/70">
                {r.review}
              </p>
            )}
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-foreground/65">
              <Avatar name={r.member.name} className="h-4 w-4 text-[7px]" />
              <Link
                href={`/members/${r.member.username}`}
                className="truncate hover:underline"
              >
                {r.member.name}
              </Link>
              · {longDate(r.at)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function HomeView({
  popular,
  topRated,
  logged,
  upcoming,
  kinds,
  you,
  friends,
  forYou,
}: HomeData) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <Suspense>
        <Show when="signed-out">
          <Welcome brands={popular.brands} />
        </Show>
      </Suspense>
      {you}

      <Section
        title={
          popular.weekly
            ? "Popular this week"
            : (popular.brands[0]?.followers ?? 0) > 0
              ? "Popular"
              : "Start exploring"
        }
        href="/brands?sort=popular"
      >
        <div className={posterGrid}>
          {popular.brands.slice(0, 16).map((b) => (
            <BrandCard key={b.id} brand={b} />
          ))}
        </div>
      </Section>

      <Section title="Recently logged">
        <Logged items={logged} />
      </Section>

      {friends}
      {forYou}

      <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
        <Section
          title="Top ranked"
          href="/brands?sort=rating"
          className="w-full"
        >
          {topRated.length === 0 ? (
            <p className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-foreground/70">
              No brand has been ranked yet. Open one and tap{" "}
              <span className="font-medium text-foreground">Rank it</span> to be
              first.
            </p>
          ) : (
            <ol className="divide-y divide-border rounded-lg border border-border bg-surface">
              {topRated.map((b, i) => (
                <li key={b.id}>
                  <Link
                    href={`/brands/${b.slug}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-foreground/[0.03]"
                  >
                    <span className="w-5 text-xs tabular-nums text-foreground/65">
                      {i + 1}
                    </span>
                    <Plate
                      name={b.name}
                      size="xs"
                      className="aspect-[2/3] w-7 rounded-sm [&>span]:!text-[10px]"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {b.name}
                    </span>
                    <span className="hidden text-xs text-foreground/65 sm:inline">
                      {b.category}
                    </span>
                    <Score value={b.rating ?? 0} size="sm" />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section
          title="Upcoming drops"
          href="/drops"
          more="Calendar"
          className="w-full"
        >
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {upcoming.map((d) => {
              const { day, month } = dayMonth(d.date);
              return (
                <li key={d.id}>
                  <Link
                    href={`/brands/${d.brandSlug}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-foreground/[0.03]"
                  >
                    <span className="w-12 shrink-0 text-center">
                      <span className="block text-sm font-semibold leading-none">
                        {day}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide text-foreground/65">
                        {month}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {d.name}
                      </span>
                      <span className="block truncate text-xs text-foreground/65">
                        {d.brandName}
                        {d.region && ` · ${d.region}`}
                      </span>
                    </span>
                    <span className="hidden text-[10px] font-medium uppercase tracking-wide text-foreground/65 sm:inline">
                      {d.type}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>

      <Section title="Browse by kind" href="/brands" more="All brands">
        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <Chip
              key={k.name}
              href={`/brands?category=${encodeURIComponent(k.name)}`}
            >
              {k.name}
              <span className="text-foreground/65">{k.count}</span>
            </Chip>
          ))}
        </div>
      </Section>

      <Footer />
      <AskArchive />
    </div>
  );
}
