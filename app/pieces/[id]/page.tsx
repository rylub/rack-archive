import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { getBrandPieces, getPiece } from "@/lib/data/queries";
import { getPrivatePhotos } from "@/lib/data/private-photos";
import { getViewerPieces } from "@/lib/data/viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PieceImage } from "@/components/brands/piece-image";
import { PhotoCredit } from "@/components/brands/photo-credit";
import { PrivatePhotoControl } from "@/components/brands/private-photo-control";
import { PhotoControl } from "@/components/wardrobe/photo-control";
import { Section, Stats } from "@/components/app/section";
import { PieceActions } from "@/components/brands/piece-actions";
import { WearControls } from "@/components/wardrobe/wear-controls";
import { ShopLinks } from "@/components/brands/shop-links";
import { JsonLd } from "@/components/app/json-ld";
import { breadcrumbs, pieceJsonLd } from "@/lib/jsonld";
import { siteUrl } from "@/lib/site";
import { StarRating } from "@/components/ui/star-rating";
import { FIT_LABELS } from "@/lib/data/pieces";
import { fitSummary } from "@/lib/fit";
import { longDate } from "@/lib/format";
import type { CataloguePiece, FitReport } from "@/lib/data/types";

export async function generateMetadata({ params }: PageProps<"/pieces/[id]">): Promise<Metadata> {
  const piece = await getPiece((await params).id);
  if (!piece) return { title: "Piece not found — Rack Archive" };
  const description = fitSummary(piece.fit) ?? `The ${piece.name} from ${piece.brand.name}: fit, quality and owners on Rack Archive.`;
  return {
    title: `${piece.brand.name} ${piece.name} — Rack Archive`,
    description,
    openGraph: {
      title: `${piece.brand.name} ${piece.name}`,
      description,
      url: `/pieces/${piece.id}`,
      ...((piece.photos[0] ?? piece.stock) && { images: [(piece.photos[0] ?? piece.stock)!.url] }),
    },
  };
}

/** Three bars: how many owners say it runs small, true or large. */
function FitBars({ fit }: { fit: FitReport }) {
  const total = fit.fit.small + fit.fit.tts + fit.fit.large;
  if (total === 0) return <p className="text-sm text-foreground/50">No fit reports yet. Own it? Rate it from your collection.</p>;
  const rows: [string, number][] = [
    [FIT_LABELS.RUNS_SMALL, fit.fit.small],
    [FIT_LABELS.TRUE_TO_SIZE, fit.fit.tts],
    [FIT_LABELS.RUNS_LARGE, fit.fit.large],
  ];
  return (
    <dl className="space-y-2">
      {rows.map(([label, n]) => (
        <div key={label} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
          <dt className="text-foreground/70">{label}</dt>
          <dd className="h-2 overflow-hidden rounded-full bg-foreground/10">
            <span className="block h-full rounded-full bg-foreground/75" style={{ width: `${(n / total) * 100}%` }} />
          </dd>
          <dd className="text-right text-xs tabular-nums text-foreground/55">{Math.round((n / total) * 100)}%</dd>
        </div>
      ))}
    </dl>
  );
}

// The viewer's own state for this piece: Own / Want, and wear + price once owned.
async function Viewer({ pieceId, brandId }: { pieceId: string; brandId: string }) {
  const mine = await getViewerPieces(brandId);
  const p = mine?.find((x) => x.id === pieceId);
  const status = p && p.status !== "SOLD" ? p.status : null;
  return (
    <div className="space-y-2">
      <PieceActions key={status ?? "none"} pieceId={pieceId} initial={mine === null ? undefined : status} />
      {p?.status === "OWNED" && (
        <WearControls pieceId={p.id} wears={p.wears ?? 0} woreToday={p.woreToday ?? false} lastWorn={p.lastWorn ?? null} price={p.price ?? null} size={p.size ?? null} />
      )}
    </div>
  );
}

// Add your own photo, right under the picture.
async function YourPhoto({ pieceId, brandId, name }: { pieceId: string; brandId: string; name: string }) {
  const mine = await getViewerPieces(brandId);
  const photo = mine?.find((x) => x.id === pieceId)?.photo ?? null;
  return (
    <>
      {photo?.waiting && <PieceImage photo={photo.url} name={`Your ${name}`} sizes="64px" className="mt-2 h-20 w-16 rounded-md ring-1 ring-border" />}
      <PhotoControl big pieceId={pieceId} name={name} photo={photo} signedIn={mine !== null} />
    </>
  );
}

type Piece = NonNullable<Awaited<ReturnType<typeof getPiece>>>;

/** What everyone sees: an owner's photo, else an openly licensed one, else the plate. */
function Picture({ piece }: { piece: Piece }) {
  const stock = piece.photos[0] ? null : piece.stock;
  return (
    <>
      <PieceImage
        photo={piece.photos[0]?.url ?? stock?.url}
        name={piece.name}
        sizes="220px"
        plate="md"
        className="aspect-[4/5] w-full rounded-lg ring-1 ring-border"
        style={stock ? { aspectRatio: `${stock.width} / ${stock.height}` } : undefined}
      />
      {stock && <PhotoCredit photo={stock} className="mt-1.5" />}
    </>
  );
}

/** The same picture, unless the viewer has saved a private one. */
async function ViewerPicture({ piece }: { piece: Piece }) {
  const photo = (await getPrivatePhotos(piece.brand.id))?.[piece.id];
  if (!photo) return <Picture piece={piece} />;
  return <PieceImage photo={photo} name={`${piece.name}, private photo`} sizes="220px" className="aspect-[4/5] w-full rounded-lg ring-1 ring-border" />;
}

async function YourPrivatePhoto({ pieceId, brandId }: { pieceId: string; brandId: string }) {
  const photos = await getPrivatePhotos(brandId);
  return photos && <PrivatePhotoControl pieceId={pieceId} saved={pieceId in photos} />;
}

function MoreGrid({ pieces }: { pieces: CataloguePiece[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {pieces.map((p) => (
        <li key={p.id}>
          <Link href={`/pieces/${p.id}`} className="block rounded-lg border border-border bg-surface p-2.5 transition-colors hover:border-foreground/30">
            <PieceImage photo={p.photo} name={p.name} sizes="(min-width: 640px) 300px, 50vw" className="aspect-[4/3] w-full rounded-md" />
            <p className="mt-2 truncate text-sm font-medium">{p.name}</p>
            <p className="text-xs text-foreground/50">{p.owners} own · {p.wanters} want</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function ViewerMore({ pieces, brandId }: { pieces: CataloguePiece[]; brandId: string }) {
  const photos = await getPrivatePhotos(brandId);
  return <MoreGrid pieces={pieces.map((p) => ({ ...p, photo: photos?.[p.id] ?? p.photo }))} />;
}

async function PieceContent({ params }: { params: PageProps<"/pieces/[id]">["params"] }) {
  const piece = await getPiece((await params).id);
  if (!piece) notFound();
  const more = (await getBrandPieces(piece.brand.id)).filter((p) => p.id !== piece.id).slice(0, 8);

  return (
    <>
      <JsonLd data={pieceJsonLd(siteUrl, { id: piece.id, name: piece.name, category: piece.category, brand: piece.brand.name, rating: piece.rating, count: piece.fit.reports })} />
      <JsonLd
        data={breadcrumbs(siteUrl, [
          { name: "Brands", path: "/brands" },
          { name: piece.brand.name, path: `/brands/${piece.brand.slug}` },
          { name: piece.name, path: `/pieces/${piece.id}` },
        ])}
      />
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pt-4 sm:px-6 md:grid-cols-[220px_1fr]">
        <div className="w-full max-w-[220px]">
          <Suspense fallback={<Picture piece={piece} />}>
            <ViewerPicture piece={piece} />
          </Suspense>
          <div className="mt-2">
            <Suspense fallback={<div className="h-9 w-full animate-pulse rounded-md bg-foreground/[0.06]" />}>
              <YourPhoto pieceId={piece.id} brandId={piece.brand.id} name={piece.name} />
            </Suspense>
            <Suspense>
              <YourPrivatePhoto pieceId={piece.id} brandId={piece.brand.id} />
            </Suspense>
          </div>
        </div>
        <div className="min-w-0">
          <Link href={`/brands/${piece.brand.slug}`} className="text-sm font-medium text-foreground/60 hover:text-foreground hover:underline">
            {piece.brand.name}
          </Link>
          <h1 className="mt-0.5 text-3xl font-semibold tracking-tight">{piece.name}</h1>
          <p className="mt-1 text-sm text-foreground/55">
            {[piece.category, piece.signature ? "Signature piece" : "Added by a member"].filter(Boolean).join(" · ")}
          </p>
          {piece.rating !== null && (
            <p className="mt-3 flex items-center gap-1.5 text-lg font-semibold">
              <Star className="h-4 w-4 fill-current" aria-hidden /> {piece.rating.toFixed(1)}
              <span className="text-xs font-normal text-foreground/50">from {piece.fit.reports} {piece.fit.reports === 1 ? "owner" : "owners"}</span>
            </p>
          )}
          <div className="mt-4">
            <ShopLinks brand={piece.brand.name} piece={piece.name} />
          </div>
          <div className="mt-4">
            <Suspense fallback={<div className="h-10 w-64 animate-pulse rounded-md bg-foreground/[0.06]" />}>
              <Viewer pieceId={piece.id} brandId={piece.brand.id} />
            </Suspense>
          </div>
        </div>
      </section>

      <Section title="By the numbers">
        <Stats
          items={[
            { label: "Own it", value: piece.owners },
            { label: "Want it", value: piece.wanters },
            { label: "Wears logged", value: piece.wears },
            { label: "Would buy again", value: piece.fit.buyAgain === null ? "–" : `${Math.round(piece.fit.buyAgain * 100)}%` },
          ]}
        />
      </Section>

      {piece.photos.length > 0 && (
        <Section title={`Photos from owners · ${piece.photos.length}`}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {piece.photos.map((x) => (
              <li key={x.id}>
                <a href={x.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${x.by}'s photo`}>
                  <PieceImage photo={x.url} name={`${piece.name}, photo by ${x.by}`} sizes="(min-width: 1024px) 200px, 50vw" className="aspect-[4/5] w-full rounded-md ring-1 ring-border" />
                </a>
                <Link href={`/members/${x.username}`} className="mt-1 block truncate text-xs text-foreground/55 hover:underline">
                  {x.by}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Fit and sizes">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <FitBars fit={piece.fit} />
            <p className="mt-3 text-sm text-foreground/65">{fitSummary(piece.fit) ?? "Owners haven't reported on fit or quality yet."}</p>
          </div>
          <div>
            {piece.sizes.length === 0 ? (
              <p className="text-sm text-foreground/50">No sizes reported yet. Own it? Add your size from your collection.</p>
            ) : (
              <>
                <p className="text-sm">
                  Most owners have <span className="font-semibold">{piece.sizes[0].size}</span>
                  <span className="text-foreground/50">
                    {" "}
                    ({piece.sizes[0].n} of {piece.sizes.reduce((s, x) => s + x.n, 0)})
                  </span>
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {piece.sizes.map((x) => (
                    <li key={x.size} className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs">
                      {x.size} <span className="text-foreground/45">· {x.n}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </Section>

      <Section title={`Owner reviews${piece.reviews.length ? ` · ${piece.reviews.length}` : ""}`}>
        {piece.reviews.length === 0 ? (
          <p className="text-sm text-foreground/50">No written reviews yet.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {piece.reviews.map((r) => (
              <li key={r.id} className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-center justify-between gap-3 text-xs text-foreground/55">
                  <span className="flex items-center gap-2">
                    {r.authorUsername ? (
                      <Link href={`/members/${r.authorUsername}`} className="font-semibold text-foreground hover:underline">
                        {r.author}
                      </Link>
                    ) : (
                      <span className="font-semibold text-foreground">{r.author}</span>
                    )}
                    <StarRating value={r.rating} readonly size="sm" />
                  </span>
                  <span>{longDate(r.date)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/80">{r.review}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {more.length > 0 && (
        <Section title={`More from ${piece.brand.name}`} href={`/brands/${piece.brand.slug}`} more="Brand page">
          <Suspense fallback={<MoreGrid pieces={more} />}>
            <ViewerMore pieces={more} brandId={piece.brand.id} />
          </Suspense>
        </Section>
      )}
    </>
  );
}

export default function PiecePage({ params }: PageProps<"/pieces/[id]">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <Link href="/brands" className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> Brands
        </Link>
      </div>
      <Suspense fallback={<div className="mx-auto mt-6 h-64 max-w-7xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <PieceContent params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
