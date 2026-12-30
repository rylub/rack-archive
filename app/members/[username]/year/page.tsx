import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getMemberYear } from "@/lib/data/queries";
import { getFollowState } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Section, Stats } from "@/components/app/section";
import { ShareButton } from "@/components/ui/share-button";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function yearOf(v: string | string[] | undefined) {
  const n = Number(Array.isArray(v) ? v[0] : v);
  const now = new Date().getUTCFullYear();
  return Number.isInteger(n) && n >= 2024 && n <= now ? n : now;
}

export async function generateMetadata({ params }: PageProps<"/members/[username]/year">): Promise<Metadata> {
  await connection(); // the date below has to be today's, not the build's
  const data = await getMemberYear(decodeURIComponent((await params).username), new Date().getUTCFullYear());
  if (!data || data.isPrivate) return { title: "Year in review — Rack Archive", robots: { index: false } };
  return {
    title: `${data.name}'s ${data.year} in clothes — Rack Archive`,
    description: `${data.summary.wears} wears logged, ${data.summary.ratings} brands ranked.`,
  };
}

async function Year({ params, searchParams }: { params: PageProps<"/members/[username]/year">["params"]; searchParams: PageProps<"/members/[username]/year">["searchParams"] }) {
  await connection();
  const [{ username }, sp] = await Promise.all([params, searchParams]);
  const year = yearOf(sp.year);
  const data = await getMemberYear(decodeURIComponent(username), year);
  if (!data) notFound();
  if (data.isPrivate && !(await getFollowState(data.username)).self) notFound();
  const s = data.summary;
  const empty = s.wears === 0 && s.ratings === 0 && s.likes === 0 && s.newPieces === 0;

  return (
    <>
      <header className="mx-auto max-w-7xl px-4 pb-2 pt-8 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/65">Year in review</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">
          <Link href={`/members/${data.username}`} className="hover:underline">
            {data.name}
          </Link>
          &apos;s {year} in clothes
        </h1>
        <div className="mt-3 flex items-center gap-4 text-xs">
          {!data.isPrivate && <ShareButton title={`${data.name}'s ${year} in clothes`} />}
          {year > 2024 && (
            <Link href={`?year=${year - 1}`} className="font-medium text-foreground/65 hover:text-foreground">
              ← {year - 1}
            </Link>
          )}
        </div>
      </header>

      {empty ? (
        <p className="mx-auto max-w-7xl px-4 py-8 text-sm text-foreground/70 sm:px-6">
          Nothing logged in {year} yet. Mark the pieces you own and tap &ldquo;Wore it today&rdquo;: it adds up fast.
        </p>
      ) : (
        <>
          <Section title="The numbers">
            <Stats
              items={[
                { label: "Wears logged", value: s.wears },
                { label: "Days logged", value: s.daysLogged },
                { label: "Brands ranked", value: s.ratings },
                { label: "New pieces", value: s.newPieces },
              ]}
            />
            <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              {s.topKind && (
                <li className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-xs text-foreground/65">Your kind</p>
                  <p className="mt-1 text-lg font-semibold">{s.topKind}</p>
                </li>
              )}
              {s.favourite && (
                <li className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-xs text-foreground/65">Top ranked</p>
                  <p className="mt-1 text-lg font-semibold">{s.favourite}</p>
                  {s.avgRating !== null && <p className="text-xs text-foreground/65">Average score {s.avgRating.toFixed(1)}</p>}
                </li>
              )}
              {s.busiestMonth !== null && (
                <li className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-xs text-foreground/65">Most logged month</p>
                  <p className="mt-1 text-lg font-semibold">{MONTHS[s.busiestMonth]}</p>
                </li>
              )}
            </ul>
          </Section>

          {s.topPieces.length > 0 && (
            <Section title="Most worn">
              <ol className="divide-y divide-border rounded-lg border border-border bg-surface">
                {s.topPieces.map((p, i) => (
                  <li key={p.pieceId} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="w-5 font-semibold tabular-nums text-foreground/65">{i + 1}</span>
                    <Link href={`/pieces/${p.pieceId}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
                      {p.piece} <span className="font-normal text-foreground/65">· {p.brand}</span>
                    </Link>
                    <span className="text-xs tabular-nums text-foreground/70">{p.wears} {p.wears === 1 ? "wear" : "wears"}</span>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </>
      )}
    </>
  );
}

export default function YearPage(props: PageProps<"/members/[username]/year">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <Suspense fallback={<div className="mx-auto mt-8 h-64 max-w-7xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <Year params={props.params} searchParams={props.searchParams} />
      </Suspense>
      <Footer />
    </div>
  );
}
