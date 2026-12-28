import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAllBrands } from "@/lib/data/queries";
import { getPrivatePhotos } from "@/lib/data/private-photos";
import { getViewerArchive, getViewerLists, getViewerPieces, getViewerStats } from "@/lib/data/viewer";
import { RankedLists } from "@/components/brands/ranked-lists";
import { StreakBar } from "@/components/wardrobe/streak-bar";
import { NewList } from "@/components/lists/new-list";
import { WardrobePanel } from "@/components/wardrobe/wardrobe-panel";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BrandCard, Plate, posterGrid } from "@/components/brands/plate";
import { ForYou } from "@/components/home/for-you";
import { PublicPage } from "@/components/collection/public-page";
import { AccountSettings } from "@/components/collection/account-settings";
import { PageHeader, Section, Stats, primaryBtn } from "@/components/app/section";
import { toFolders, type Folder } from "@/lib/collection";
import { wardrobeStats } from "@/lib/wardrobe";
import { footprint } from "@/lib/footprint";
import { FootprintCard } from "@/components/wardrobe/footprint-card";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "Your collection — Rack Archive" };

/** A folder tile: up to four posters fanned, the kind and a count. */
function FolderCard({ folder }: { folder: Folder }) {
  return (
    <Link
      href={`/collection?folder=${encodeURIComponent(folder.kind)}`}
      className="group block rounded-lg border border-border bg-surface p-3 transition-colors hover:border-foreground/30"
    >
      <div className="flex h-24 items-end">
        {folder.brands.slice(0, 4).map((b, i) => (
          <Plate
            key={b.id}
            name={b.name}
            size="xs"
            className={`aspect-[2/3] w-14 rounded-md shadow-[2px_0_8px_rgb(0_0_0/0.14)] ring-1 ring-border ${i ? "-ml-5" : ""}`}
          />
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold">{folder.kind}</p>
      <p className="text-xs text-foreground/50">
        {folder.brands.length} {folder.brands.length === 1 ? "brand" : "brands"}
      </p>
    </Link>
  );
}

// Member-specific, so it renders per request behind Suspense.
async function Collection({ searchParams }: { searchParams: PageProps<"/collection">["searchParams"] }) {
  const [sp, archive, myPieces, viewerStats, privatePhotos] = await Promise.all([
    searchParams,
    getAllBrands().then(getViewerArchive),
    getViewerPieces(),
    getViewerStats(),
    getPrivatePhotos(),
  ]);
  const pieces = myPieces && myPieces.map((p) => ({ ...p, privatePhoto: privatePhotos?.[p.id] }));
  if (!archive) redirect("/sign-in");
  const { following: liked, ratings, user } = archive;
  const wardrobe = pieces ?? [];
  const owned = wardrobe.filter((p) => p.status === "OWNED");
  const stats = wardrobeStats(wardrobe);
  const bySlug = new Map((await getAllBrands()).map((b) => [b.slug, b]));
  const prints = footprint(owned.map((p) => bySlug.get(p.brandSlug) ?? null));
  const wanted = wardrobe.filter((p) => p.status === "WISHLIST");
  const mine = new Map(ratings.map((r) => [r.brand.id, r.rating]));
  const avg = ratings.length ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : null;
  const folders = toFolders(liked);
  const unranked = liked.filter((b) => !mine.has(b.id)).length;
  const folderParam = Array.isArray(sp.folder) ? sp.folder[0] : sp.folder;
  const open = folders.find((f) => f.kind === folderParam);

  const header = (
    <PageHeader title="Your collection" subtitle={<PublicPage username={user.username} bio={user.bio} isPrivate={user.isPrivate} />} />
  );

  if (liked.length === 0 && ratings.length === 0 && wardrobe.length === 0) {
    return (
      <>
        {header}
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-lg border border-dashed border-border px-6 py-14 text-center">
            <p className="text-base font-medium">Nothing here yet</p>
            <p className="mt-1 text-sm text-foreground/55">Like the brands you wear and they&apos;ll be sorted into folders here.</p>
            <Link href="/onboarding" className={`${primaryBtn} mt-5`}>
              Pick your brands
            </Link>
          </div>
        </section>
      </>
    );
  }

  if (open) {
    return (
      <>
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
          <Link href="/collection" className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 hover:text-foreground">
            <ArrowLeft className="h-3 w-3" /> Your collection
          </Link>
        </div>
        <PageHeader
          className="pt-3 md:pt-4"
          title={open.kind}
          subtitle={`${open.brands.length} liked ${open.brands.length === 1 ? "brand" : "brands"}`}
        >
          <Link href={`/brands?category=${encodeURIComponent(open.kind)}`} className="text-xs font-medium text-foreground/55 hover:text-foreground">
            Find more {open.kind.toLowerCase()}
          </Link>
        </PageHeader>
        <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
          <div className={posterGrid}>
            {open.brands.map((b) => (
              <BrandCard key={b.id} brand={b} mine={{ rating: mine.get(b.id), liked: true }} />
            ))}
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {header}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <Stats
          items={[
            { label: "Brands liked", value: liked.length },
            { label: "Ranked", value: ratings.length, href: "#ratings" },
            { label: "Pieces owned", value: owned.length, href: "#pieces" },
            { label: "Avg score", value: avg === null ? "–" : avg.toFixed(1), href: "#ratings" },
          ]}
        />
        {viewerStats && owned.length > 0 && <StreakBar streak={viewerStats.streak} />}
      </section>

      <Section title={`Folders · ${folders.length}`} href="/brands" more="Like more">
        {folders.length === 0 ? (
          <p className="text-sm text-foreground/50">Like a brand from its page and it lands in a folder for its kind.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {folders.map((f) => (
              <FolderCard key={f.kind} folder={f} />
            ))}
          </div>
        )}
      </Section>

      {unranked > 0 && (
        <div className="mx-auto mb-2 flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <p className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm sm:flex sm:items-center sm:justify-between">
            <span>
              You&apos;ve liked <span className="font-semibold">{unranked}</span> {unranked === 1 ? "brand" : "brands"} you haven&apos;t ranked yet.
            </span>
            <Link href="/rank" className="mt-2 inline-block font-medium text-foreground hover:underline sm:mt-0">
              Rank them →
            </Link>
          </p>
        </div>
      )}
      <Section id="ratings" title={`Your rankings · ${ratings.length}`} href={ratings.length > 0 ? `/members/${user.username}/rankings` : undefined} more="Share">
        {ratings.length === 0 ? (
          <p className="text-sm text-foreground/50">
            You haven&apos;t ranked anything yet. Open a brand and tap <span className="font-medium text-foreground">Rank it</span> to compare it with others in the same kind, or{" "}
            <Link href="/rank/import" className="font-medium text-foreground underline-offset-4 hover:underline">
              paste a list
            </Link>{" "}
            if you already know your order.
          </p>
        ) : (
          <RankedLists items={ratings} />
        )}
      </Section>

      <Section id="pieces" title={`Pieces · ${owned.length} owned · ${wanted.length} wanted`} href="/collection/year" more="Your year">
        {owned.length > 0 && <FootprintCard footprint={prints} />}
        {owned.length > 0 && (
          <div className="mb-4">
            <Stats
              items={[
                { label: stats.priced < stats.owned ? `Spent (${stats.priced}/${stats.owned} priced)` : "Spent", value: money(stats.spent) },
                { label: "Wears logged", value: stats.wears },
                { label: "Avg cost per wear", value: stats.avgCostPerWear === null ? "–" : money(stats.avgCostPerWear) },
                { label: "Never worn", value: stats.unworn.length },
              ]}
            />
            {stats.unworn.length > 0 && stats.wears > 0 && (
              <p className="mt-2 text-xs text-foreground/50">
                Never logged as worn: {stats.unworn.slice(0, 5).map((p) => p.name).join(", ")}
                {stats.unworn.length > 5 && ` and ${stats.unworn.length - 5} more`}. Wear them, or pass them on.
              </p>
            )}
          </div>
        )}
        {wardrobe.length === 0 ? (
          <p className="text-sm text-foreground/50">Open a brand and mark the pieces you own or want.</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-foreground/60">Owned</p>
              {owned.length ? <WardrobePanel pieces={owned} /> : <p className="text-sm text-foreground/50">None yet.</p>}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-foreground/60">Want</p>
              {wanted.length ? <WardrobePanel pieces={wanted} /> : <p className="text-sm text-foreground/50">None yet.</p>}
            </div>
          </div>
        )}
      </Section>

      <Section id="account" title="Account">
        <AccountSettings username={user.username} />
      </Section>
    </>
  );
}

function CollectionSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 pt-10 sm:px-6">
      <div className="h-8 w-56 rounded bg-foreground/[0.06]" />
      <div className="mt-6 h-[74px] rounded-lg border border-border bg-surface" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-40 rounded-lg border border-border bg-surface" />
        ))}
      </div>
    </div>
  );
}

// The member's lists, including empty ones still being built.
async function YourLists() {
  const lists = await getViewerLists();
  if (!lists) return null;
  return (
    <Section id="lists" title={`Your lists · ${lists.length}`}>
      <div className="grid gap-6 lg:grid-cols-2">
        {lists.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {lists.map((l) => (
              <li key={l.id}>
                <Link href={`/lists/${l.id}`} className="flex items-center justify-between gap-4 px-4 py-2.5 hover:bg-foreground/[0.03]">
                  <span className="min-w-0 truncate text-sm font-medium">{l.title}</span>
                  <span className="shrink-0 text-xs text-foreground/45">
                    {l.count} {l.count === 1 ? "brand" : "brands"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-foreground/50">Group brands around an idea, in the order you&apos;d rank them.</p>
        )}
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="mb-3 text-xs font-semibold text-foreground/60">New list</p>
          <NewList />
        </div>
      </div>
    </Section>
  );
}

export default function CollectionPage({ searchParams }: PageProps<"/collection">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <Suspense fallback={<CollectionSkeleton />}>
        <Collection searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <YourLists />
      </Suspense>
      <Suspense fallback={null}>
        <ForYou emptyPrompt />
      </Suspense>
      <Footer />
    </div>
  );
}
