import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { Navbar } from "@/components/layout/navbar";
import { PageHeader, Section, secondaryBtn } from "@/components/app/section";
import { PieceImage } from "@/components/brands/piece-image";
import { ModeratePhoto } from "@/components/admin/moderate-photo";
import { FACT_SOURCES } from "@/lib/data/fact-sources";
import { FACTS, FAST_FASHION } from "@/lib/data/facts";
import { photoUrl } from "@/lib/photo-url";
import { Resolve } from "@/components/admin/resolve";
import { ago } from "@/lib/format";

export const metadata: Metadata = { title: "Moderation — Rack Archive", robots: { index: false } };

/** What the site says now, so it can be compared with a member's correction. */
function currentFact(brandId: string, field: string) {
  if (field === "fastFashion") return FAST_FASHION.has(brandId) ? "Yes" : "No";
  const facts = FACTS[brandId];
  if (field === "madeIn") return FACT_SOURCES[brandId]?.madeIn?.value ?? facts?.madeIn ?? "–";
  return field === "ecoScore" && facts ? `${facts.eco}/5` : "–";
}

const FIELD: Record<string, string> = { madeIn: "Made in", ecoScore: "Sustainability", fastFashion: "Fast fashion", other: "Other" };

async function Queue() {
  if (!(await getAdmin())) notFound();
  const photoInclude = {
    user: { select: { username: true } },
    piece: { select: { id: true, name: true, brand: { select: { name: true } } } },
  } as const;
  const [waiting, shown, facts, reviews] = await Promise.all([
    db.piecePhoto.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 60, include: photoInclude }),
    db.piecePhoto.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 24, include: photoInclude }),
    db.factReport.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { brand: { select: { id: true, slug: true, name: true } }, user: { select: { username: true } } },
    }),
    db.reviewReport.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: {
        user: { select: { username: true } },
        rating: { select: { review: true, rating: true, brand: { select: { slug: true, name: true } }, user: { select: { username: true } } } },
      },
    }),
  ]);

  return (
    <>
      {[
        { title: `Photos waiting · ${waiting.length}`, rows: waiting, empty: "No photos to check." },
        { title: "Latest approved photos", rows: shown, empty: "None yet." },
      ].map((group) => (
        <Section key={group.title} title={group.title}>
          {group.rows.length === 0 ? (
            <p className="text-sm text-foreground/50">{group.empty}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {group.rows.map((p) => (
                <li key={p.id}>
                  <a href={photoUrl(p.path)} target="_blank" rel="noopener noreferrer">
                    <PieceImage photo={photoUrl(p.path)} name={p.piece.name} sizes="(min-width: 1024px) 200px, 50vw" className="aspect-[4/5] w-full rounded-md ring-1 ring-border" />
                  </a>
                  <Link href={`/pieces/${p.piece.id}`} className="mt-1.5 block truncate text-sm font-medium hover:underline">
                    {p.piece.brand.name} {p.piece.name}
                  </Link>
                  <p className="truncate text-xs text-foreground/50">
                    {p.user.username} · {ago(p.createdAt.toISOString())}
                  </p>
                  <ModeratePhoto id={p.id} waiting={p.status === "PENDING"} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      ))}

      <Section title={`Reported reviews · ${reviews.length}`}>
        {reviews.length === 0 ? (
          <p className="text-sm text-foreground/50">Nothing to review.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {reviews.map((r) => (
              <li key={r.id} className="space-y-1.5 px-4 py-3 text-sm">
                <p className="text-xs text-foreground/55">
                  <span className="font-semibold text-foreground">{r.reason}</span> · reported by {r.user.username} {ago(r.createdAt.toISOString())} ago ·{" "}
                  review by {r.rating.user.username} of{" "}
                  <Link href={`/brands/${r.rating.brand.slug}`} className="underline">
                    {r.rating.brand.name}
                  </Link>{" "}
                  ({r.rating.rating.toFixed(1)}/10)
                </p>
                <p className="whitespace-pre-line text-foreground/80">{r.rating.review ?? "(review text already removed)"}</p>
                <Resolve kind="review" id={r.id} options={[{ outcome: "remove", label: "Remove text" }, { outcome: "dismiss", label: "Keep" }]} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Fact corrections · ${facts.length}`}>
        {facts.length === 0 ? (
          <p className="text-sm text-foreground/50">Nothing to review.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {facts.map((f) => (
              <li key={f.id} className="space-y-1.5 px-4 py-3 text-sm">
                <p className="text-xs text-foreground/55">
                  <Link href={`/brands/${f.brand.slug}`} className="font-semibold text-foreground underline">
                    {f.brand.name}
                  </Link>{" "}
                  · {FIELD[f.field] ?? f.field} · now: {currentFact(f.brand.id, f.field)} ·{" "}
                  {f.user?.username ?? "deleted member"} {ago(f.createdAt.toISOString())} ago
                </p>
                <p className="text-foreground/80">{f.suggestion}</p>
                {f.source && (
                  <a href={f.source} target="_blank" rel="noopener noreferrer nofollow" className="block truncate text-xs underline">
                    {f.source}
                  </a>
                )}
                <Resolve kind="fact" id={f.id} options={[{ outcome: "accept", label: "Applied" }, { outcome: "dismiss", label: "Dismiss" }]} />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-foreground/45">Apply accepted fixes in lib/data/facts.ts, then run npm run db:seed.</p>
      </Section>
    </>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Moderation" subtitle="Open reports, oldest first.">
        <Link href="/admin/photos" className={secondaryBtn}>
          Fill in photos
        </Link>
      </PageHeader>
      <Suspense fallback={null}>
        <Queue />
      </Suspense>
    </div>
  );
}
