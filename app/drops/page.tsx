import type { Metadata } from "next";
import Link from "next/link";
import { getUpcomingDrops } from "@/lib/data/queries";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader, Section } from "@/components/app/section";
import { DropSource } from "@/components/brands/drop-source";
import { Plate } from "@/components/brands/plate";
import { dayMonth } from "@/lib/format";

export const metadata: Metadata = {
  title: "Drops — Rack Archive",
  description: "Upcoming clothing and shoe releases, each with a source.",
};

function monthKey(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

export default async function DropsPage() {
  const sorted = await getUpcomingDrops();
  const months = new Map<string, typeof sorted>();
  for (const d of sorted) {
    const k = monthKey(d.date);
    months.set(k, [...(months.get(k) ?? []), d]);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Drops" subtitle="Releases coming up, each with the source for its date. Dates can change." />

      {months.size === 0 && (
        <p className="mx-auto max-w-7xl px-4 text-sm text-foreground/50 sm:px-6">Nothing on the calendar right now.</p>
      )}

      {[...months.entries()].map(([month, drops]) => (
        <Section key={month} title={month}>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {drops.map((d) => {
              const { day, month: mon } = dayMonth(d.date);
              return (
                <li key={d.id} className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-foreground/[0.03]">
                  <span className="w-10 shrink-0 text-center">
                    <span className="block text-lg font-semibold leading-none">{day}</span>
                    <span className="text-[10px] uppercase tracking-wide text-foreground/45">{mon}</span>
                  </span>
                  <Plate name={d.brandName} size="xs" className="aspect-[2/3] w-8 shrink-0 rounded-sm [&>span]:!text-[10px]" />
                  <span className="min-w-0 flex-1">
                    {/* The link covers the whole row; the source link sits above it. */}
                    <Link href={`/brands/${d.brandSlug}`} className="block text-sm font-medium after:absolute after:inset-0">
                      {d.name}
                    </Link>
                    <span className="block text-xs text-foreground/50">
                      {d.brandName}
                      {d.region && ` · ${d.region} date`}
                    </span>
                    <DropSource drop={d} className="relative z-10 w-fit" />
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-foreground/55">
                    {d.type}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      ))}
      <Footer />
    </div>
  );
}
