import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { JsonLd } from "@/components/app/json-ld";
import { brandJsonLd, breadcrumbs } from "@/lib/jsonld";
import { siteUrl } from "@/lib/site";
import { getBrand, getBrandDrops, getBrandPieces, getBrandReviews, getBrandSlugs, getFitReport, getSimilarBrands, getPublicLists } from "@/lib/data/queries";
import { getPrivatePhotos } from "@/lib/data/private-photos";
import { getViewerBrandState, getViewerPieces, getViewerLists } from "@/lib/data/viewer";
import { WardrobePanel } from "@/components/wardrobe/wardrobe-panel";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BrandDetail, BrandDetailSkeleton } from "@/components/brands/brand-detail";
import { BrandActions, BrandActionsSkeleton } from "@/components/brands/brand-actions";
import { AddToList } from "@/components/lists/add-to-list";
import { PieceCatalogue } from "@/components/brands/piece-catalogue";
import { Section } from "@/components/app/section";

export async function generateStaticParams() {
  return (await getBrandSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const brand = await getBrand((await params).slug);
  if (!brand) return { title: "Brand not found — Rack Archive" };
  const description = brand.description ?? `${brand.name} in the Rack Archive.`;
  return {
    title: `${brand.name} — Rack Archive`,
    description,
    openGraph: { title: brand.name, description, url: `/brands/${brand.slug}` },
  };
}

// Member-specific: reads auth, so it streams in behind its own boundary.
async function ViewerActions({ brandId, slug, name }: { brandId: string; slug: string; name: string }) {
  const [state, lists] = await Promise.all([getViewerBrandState(brandId), getViewerLists(brandId)]);
  return (
    <>
      <BrandActions slug={slug} name={name} initial={state} />
      {lists && <AddToList slug={slug} name={name} initial={lists} />}
    </>
  );
}

// The piece grid, with the member's Own / Want marks. Visitors get counts and a sign-in prompt.
async function Pieces({ brandId, slug, name }: { brandId: string; slug: string; name: string }) {
  const [all, mine, privatePhotos] = await Promise.all([getBrandPieces(brandId), getViewerPieces(brandId), getPrivatePhotos(brandId)]);
  const pieces = all.map((p) => ({ ...p, photo: privatePhotos?.[p.id] ?? p.photo }));
  const marks = mine && Object.fromEntries(mine.filter((p) => p.status !== "SOLD").map((p) => [p.id, p.status as "OWNED" | "WISHLIST"]));
  return <PieceCatalogue pieces={pieces} mine={marks} brand={{ slug, name }} />;
}

function PiecesSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-48 rounded-lg border border-border bg-surface" />
      ))}
    </div>
  );
}

// The member's owned pieces from this brand, where they rate fit and quality.
async function ViewerWardrobe({ brandId, slug, name }: { brandId: string; slug: string; name: string }) {
  const pieces = (await getViewerPieces(brandId))?.filter((p) => p.status === "OWNED");
  if (!pieces?.length) return null;
  return (
    <Section title={`Your ${name} pieces · rate the fit`}>
      <WardrobePanel pieces={pieces} brand={{ slug, name }} hideAdd />
    </Section>
  );
}

// Reads the URL param inside Suspense so the page frame stays in the shared App Shell.
async function BrandContent({ params }: { params: PageProps<"/brands/[slug]">["params"] }) {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) notFound();

  const [drops, similar, reviews, fit, lists] = await Promise.all([
    getBrandDrops(slug),
    getSimilarBrands(brand),
    getBrandReviews(brand.id),
    getFitReport(brand.id),
    getPublicLists({ brandId: brand.id, limit: 3 }),
  ]);

  return (
    <>
    <JsonLd data={brandJsonLd(siteUrl, { slug: brand.slug, name: brand.name, description: brand.description, rating: brand.rating, count: brand.ratingCount })} />
    <JsonLd data={breadcrumbs(siteUrl, [{ name: "Brands", path: "/brands" }, { name: brand.name, path: `/brands/${brand.slug}` }])} />
    <BrandDetail
      brand={brand}
      drops={drops}
      similar={similar}
      reviews={reviews}
      fit={fit}
      lists={lists}
      pieces={
        <Suspense fallback={<PiecesSkeleton />}>
          <Pieces brandId={brand.id} slug={brand.slug} name={brand.name} />
        </Suspense>
      }
      wardrobe={
        <Suspense fallback={null}>
          <ViewerWardrobe brandId={brand.id} slug={brand.slug} name={brand.name} />
        </Suspense>
      }
      actions={
        <Suspense fallback={<BrandActionsSkeleton />}>
          <ViewerActions brandId={brand.id} slug={brand.slug} name={brand.name} />
        </Suspense>
      }
    />
    </>
  );
}

export default function BrandPage({ params }: PageProps<"/brands/[slug]">) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <Link
          href="/brands"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
          Brands
        </Link>
      </div>
      <Suspense fallback={<BrandDetailSkeleton />}>
        <BrandContent params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
