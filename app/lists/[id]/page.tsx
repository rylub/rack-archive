import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getList } from "@/lib/data/queries";
import { viewerOwnsList } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Plate } from "@/components/brands/plate";
import { ListHeaderTools, ListItemTools } from "@/components/lists/list-owner-tools";
import { longDate } from "@/lib/format";
import { ShareButton } from "@/components/ui/share-button";

export async function generateMetadata({ params }: PageProps<"/lists/[id]">): Promise<Metadata> {
  const list = await getList((await params).id);
  if (!list || list.ownerPrivate) return { title: "List — Rack Archive", robots: { index: false } };
  const description = list.note ?? `${list.count} brands, chosen by ${list.owner.name}.`;
  return {
    title: `${list.title}, by ${list.owner.name} — Rack Archive`,
    description,
    openGraph: { title: `${list.title}, by ${list.owner.name}`, description, url: `/lists/${list.id}` },
  };
}

async function ListContent({ params }: { params: PageProps<"/lists/[id]">["params"] }) {
  const { id } = await params;
  const list = await getList(id);
  if (!list) notFound();
  const owner = await viewerOwnsList(id);
  // A private member's lists are theirs alone.
  if (list.ownerPrivate && !owner) notFound();

  return (
    <>
      <header className="mx-auto max-w-4xl px-4 pb-4 pt-4 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{list.title}</h1>
        <p className="mt-1 text-sm text-foreground/55">
          By{" "}
          <Link href={`/members/${list.owner.username}`} className="font-medium text-foreground hover:underline">
            {list.owner.name}
          </Link>{" "}
          · {list.count} {list.count === 1 ? "brand" : "brands"} · updated {longDate(list.updated)}
        </p>
        {list.note && <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-foreground/70">{list.note}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {!list.ownerPrivate && <ShareButton title={`${list.title}, by ${list.owner.name}`} />}
        </div>
        {owner && <ListHeaderTools id={list.id} title={list.title} note={list.note} />}
      </header>

      <section className="mx-auto max-w-4xl px-4 pb-8 sm:px-6">
        {list.items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-foreground/50">
            {owner ? (
              <>
                Nothing here yet. Open any brand and choose &ldquo;Add to a list&rdquo;.{" "}
                <Link href="/brands" className="font-medium text-foreground underline underline-offset-4">
                  Browse brands
                </Link>
              </>
            ) : (
              "This list is still empty."
            )}
          </p>
        ) : (
          <ol className="divide-y divide-border rounded-lg border border-border bg-surface">
            {list.items.map((b, i) => (
              <li key={b.id} className="flex items-center gap-3 px-4 py-2.5 sm:gap-4">
                <span className="w-6 shrink-0 text-sm font-semibold tabular-nums text-foreground/40">{i + 1}</span>
                <Link href={`/brands/${b.slug}`} className="group flex min-w-0 flex-1 items-center gap-3">
                  <Plate name={b.name} size="xs" className="aspect-[2/3] w-10 shrink-0 rounded ring-1 ring-border [&>span]:!text-sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium group-hover:underline">{b.name}</span>
                    <span className="block truncate text-xs text-foreground/50">{[b.category, b.origin].filter(Boolean).join(" · ")}</span>
                  </span>
                </Link>
                {owner ? (
                  <ListItemTools listId={list.id} slug={b.slug} name={b.name} first={i === 0} last={i === list.items.length - 1} />
                ) : (
                  b.rating !== null && <span className="shrink-0 text-sm font-semibold tabular-nums">{b.rating.toFixed(1)}</span>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse px-4 pt-4 sm:px-6">
      <div className="h-8 w-64 rounded bg-foreground/[0.06]" />
      <div className="mt-6 h-64 rounded-lg border border-border bg-surface" />
    </div>
  );
}

export default function ListPage({ params }: PageProps<"/lists/[id]">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-6">
        <Link href="/lists" className="text-xs font-medium text-foreground/50 transition-colors hover:text-foreground">
          ← All lists
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <ListContent params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
