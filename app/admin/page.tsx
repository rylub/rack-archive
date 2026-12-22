import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { Navbar } from "@/components/layout/navbar";
import { PageHeader, Section } from "@/components/app/section";
import { Resolve } from "@/components/admin/resolve";
import { ago } from "@/lib/format";

export const metadata: Metadata = { title: "Moderation — Rack Archive", robots: { index: false } };

const FIELD: Record<string, string> = { madeIn: "Made in", ecoScore: "Sustainability", fastFashion: "Fast fashion", other: "Other" };

async function Queue() {
  if (!(await getAdmin())) notFound();
  const [facts, reviews] = await Promise.all([
    db.factReport.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { brand: { select: { slug: true, name: true, madeIn: true, ecoScore: true, fastFashion: true } }, user: { select: { username: true } } },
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
                  · {FIELD[f.field] ?? f.field} · now: {f.field === "madeIn" ? f.brand.madeIn : f.field === "ecoScore" ? `${f.brand.ecoScore}/5` : f.field === "fastFashion" ? (f.brand.fastFashion ? "Yes" : "No") : "–"} ·{" "}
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
      <PageHeader title="Moderation" subtitle="Open reports, oldest first." />
      <Suspense fallback={null}>
        <Queue />
      </Suspense>
    </div>
  );
}
