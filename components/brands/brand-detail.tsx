import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";
import { Score } from "@/components/brands/score";
import { Plate, PosterShelf } from "@/components/brands/plate";
import { AskArchive } from "@/components/layout/ask-archive";
import { ShareButton } from "@/components/ui/share-button";
import { Chip, Section } from "@/components/app/section";
import type { BrandView, DropView, FitReport, ListSummary, ReviewView } from "@/lib/data/types";
import { fitSummary } from "@/lib/fit";
import { FAST_FASHION_CAP } from "@/lib/data/facts";
import { FACT_SOURCES, sourceDate, type Source } from "@/lib/data/fact-sources";
import { longDate } from "@/lib/format";
import { Reviews } from "@/components/brands/reviews";
import { DropPicture } from "@/components/brands/drop-picture";
import { DropSource } from "@/components/brands/drop-source";
import { FactCorrection } from "@/components/brands/fact-correction";
import { ShopLinks } from "@/components/brands/shop-links";
import { ListCard } from "@/components/lists/list-card";
import { cn } from "@/lib/utils";

type Props = {
  brand: BrandView;
  drops: DropView[];
  similar: BrandView[];
  reviews: ReviewView[];
  fit: FitReport;
  /** Like / rate / list controls, streamed in separately (member-specific). */
  actions: React.ReactNode;
  /** The piece grid with the member's Own / Want marks, streamed in separately. */
  pieces: React.ReactNode;
  /** The member's own pieces from this brand, for rating fit. */
  wardrobe: React.ReactNode;
  lists?: ListSummary[];
};

const ECO_WORDS = ["", "Poor", "Weak", "Fair", "Good", "Leading"];

/** Five small bars, filled up to the score. */
function Meter({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-1" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cn("h-1.5 w-5 rounded-full", i <= value ? "bg-foreground/80" : "bg-foreground/15")} />
      ))}
    </span>
  );
}

function SourceLine({ source }: { source: Source }) {
  return (
    <p className="mt-1 text-[11px] leading-relaxed text-foreground/55">
      Source:{" "}
      <a
        href={source.url}
        title={source.title}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="underline decoration-foreground/30 underline-offset-2 hover:text-foreground hover:decoration-foreground"
      >
        {source.publisher}, {sourceDate(source.date)}
        <ExternalLink className="ml-0.5 inline h-3 w-3 align-[-1px] opacity-50" aria-hidden />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>{" "}
      · checked {sourceDate(source.checked)}
    </p>
  );
}

function Fact({ label, estimate, className, children }: { label: string; estimate?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-lg border border-border bg-surface p-4", className)}>
      <dt className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">
        {label}
        {estimate && (
          <span className="rounded-sm border border-border px-1.5 py-0.5 text-[9px] font-medium tracking-wide text-foreground/50">
            Estimate
          </span>
        )}
      </dt>
      <dd className="mt-2">{children}</dd>
    </div>
  );
}

export function BrandFacts({ brand, fit }: { brand: BrandView; fit: FitReport }) {
  const fitLine = fitSummary(fit);
  const { madeIn, fastFashion, sustainability = [] } = FACT_SOURCES[brand.id] ?? {};
  const sourced = !!madeIn || !!fastFashion || sustainability.length > 0;
  // With sourced facts to show, the score gets a full-width card at the end of the grid.
  const wide = sustainability.length > 0;
  return (
    <>
      <dl className={cn("grid gap-3 sm:grid-cols-2", wide ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
        <Fact label="Fast fashion">
          <p className="text-lg font-semibold">{brand.fastFashion ? "Yes" : "No"}</p>
          <p className="mt-1 text-xs leading-relaxed text-foreground/55">
            {brand.fastFashion
              ? (fastFashion?.claim ?? "Rapid trend turnover, very high volume, low prices.")
              : "Not a fast-fashion business model."}
          </p>
          {brand.fastFashion && fastFashion && <SourceLine source={fastFashion.source} />}
        </Fact>
        <Fact label="Made in" estimate={!madeIn}>
          <p className="text-lg font-semibold leading-snug">{madeIn?.value ?? brand.madeIn ?? "Not known"}</p>
          {madeIn && (
            <>
              <p className="mt-1 text-xs leading-relaxed text-foreground/55">{madeIn.claim}</p>
              <SourceLine source={madeIn.source} />
            </>
          )}
          {brand.origin && <p className="mt-1 text-xs text-foreground/55">Brand from {brand.origin}</p>}
        </Fact>
        <Fact label="Sustainability" estimate className={wide ? "order-last sm:col-span-2 lg:col-span-3" : undefined}>
          {brand.ecoScore !== null ? (
            <>
              <p className="flex items-center gap-3">
                <span className="text-lg font-semibold">
                  {brand.ecoScore}/5 · {ECO_WORDS[brand.ecoScore]}
                </span>
                <Meter value={brand.ecoScore} />
              </p>
              {/* Our unsourced note gives way to the sourced facts below. */}
              {brand.ecoNote && !wide && <p className="mt-1 text-xs leading-relaxed text-foreground/55">{brand.ecoNote}</p>}
            </>
          ) : (
            <p className="text-lg font-semibold text-foreground/50">Not rated yet</p>
          )}
          {wide && (
            <>
              <p className="mt-1 text-xs text-foreground/55">
                The score is our own judgement.{" "}
                {brand.fastFashion && `Fast fashion gets ${FAST_FASHION_CAP} at most, because of how much it makes. `}
                {sustainability.length === 1 ? "This fact has" : "These facts have"} a source:
              </p>
              <ul className="mt-3 grid gap-3 border-t border-border pt-3 lg:grid-cols-3 lg:gap-6">
                {sustainability.map((f) => (
                  <li key={f.claim}>
                    <p className="text-xs leading-relaxed text-foreground/75">{f.claim}</p>
                    <SourceLine source={f.source} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Fact>
        <Fact label="Overall, by members">
          {brand.rating !== null ? (
            <p className="flex items-center gap-2 text-lg font-semibold">
              <Score value={brand.rating} size="md" />
              <span className="text-xs font-normal text-foreground/55">
                out of 10 · {brand.ratingCount.toLocaleString()} {brand.ratingCount === 1 ? "ranking" : "rankings"}
              </span>
            </p>
          ) : (
            <p className="text-lg font-semibold text-foreground/50">Not ranked yet</p>
          )}
          <p className="mt-1 text-xs leading-relaxed text-foreground/55">{fitLine ?? "No fit reports from owners yet."}</p>
        </Fact>
      </dl>
      <div className="mt-3 flex items-start gap-1.5 text-xs text-foreground/45">
        <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
        <div>
        {sourced ? (
          <>
            Facts with a source link are our summary of what that source said on its date. Anything marked
            &ldquo;Estimate&rdquo; is Rack Archive&apos;s own view from public information, not an audit or certification.
          </>
        ) : (
          <>
            &ldquo;Made in&rdquo; and sustainability are Rack Archive estimates from public information (brand reports,
            certifications, where production happens). They are not audits or certifications.
          </>
        )}{" "}
        <FactCorrection slug={brand.slug} name={brand.name} />
        </div>
      </div>
    </>
  );
}

export function BrandDetail({ brand, drops, similar, reviews, fit, actions, pieces, wardrobe, lists = [] }: Props) {
  const meta = [brand.origin, brand.priceRange].filter(Boolean).join(" · ");
  return (
    <>
      {/* ── HEADER ──────────────────────────────────────────── */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-4 pt-6 sm:px-6 md:grid-cols-[180px_1fr] lg:grid-cols-[200px_1fr_340px] lg:gap-8">
        <Plate name={brand.name} size="md" className="hidden aspect-[2/3] w-full rounded-lg ring-1 ring-border md:flex" />
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            <Plate name={brand.name} size="xs" className="aspect-[2/3] w-16 shrink-0 rounded-md ring-1 ring-border md:hidden" />
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{brand.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground/55">
                {brand.category && (
                  <Link href={`/brands?category=${encodeURIComponent(brand.category)}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                    {brand.category}
                  </Link>
                )}
                {meta && <span>· {meta}</span>}
                {brand.fastFashion && (
                  <span className="rounded-sm bg-foreground px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-background">
                    Fast fashion
                  </span>
                )}
              </p>
            </div>
          </div>
          {brand.description && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-foreground/75">{brand.description}</p>}
          {brand.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {brand.tags.map((t) => (
                <Chip key={t} href={`/brands?tag=${encodeURIComponent(t)}`}>
                  {t}
                </Chip>
              ))}
            </div>
          )}
          <div className="mt-4">
            <ShopLinks brand={brand.name} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground/60">
            <span>
              <span className="font-semibold text-foreground">{brand.followers.toLocaleString()}</span>{" "}
              {brand.followers === 1 ? "like" : "likes"}
            </span>
            <span>
              <span className="font-semibold text-foreground">{brand.ratingCount.toLocaleString()}</span>{" "}
              {brand.ratingCount === 1 ? "ranking" : "rankings"}
            </span>
            <Link href={`/compare?b=${brand.slug}`} className="text-xs font-medium text-foreground/50 hover:text-foreground">
              Compare
            </Link>
            <ShareButton title={`${brand.name} — Rack Archive`} />
          </div>
        </div>
        <div className="space-y-3 md:col-span-2 lg:col-span-1">{actions}</div>
      </section>

      <Section title="The facts">
        <BrandFacts brand={brand} fit={fit} />
      </Section>

      <Section title={`Pieces from ${brand.name}`}>{pieces}</Section>

      {wardrobe}

      <Reviews brandName={brand.name} reviews={reviews} />

      {drops.length > 0 && (
        <Section title="Drops" href="/drops" more="Calendar">
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {drops.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <DropPicture drop={d} className="aspect-square w-14 shrink-0 rounded-md [&>span]:!text-sm" />
                <span className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block font-medium">{d.name}</span>
                    <DropSource drop={d} />
                  </span>
                  <span className="shrink-0 text-xs text-foreground/55">
                    {d.type} · {longDate(d.date)}
                    {d.region && ` (${d.region})`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-foreground/45">Dates come from the linked source and can change.</p>
        </Section>
      )}

      {lists.length > 0 && (
        <Section title="In members' lists" href="/lists">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <ListCard key={l.id} list={l} />
            ))}
          </div>
        </Section>
      )}

      {similar.length > 0 && (
        <Section title="Similar brands">
          <PosterShelf brands={similar} />
        </Section>
      )}

      <Section title="Ask the Archive">
        <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground/70">Unsure how {brand.name} fits, or where to start?</p>
          <AskArchive variant="link" topic={brand.name} />
        </div>
      </Section>
    </>
  );
}

export function BrandDetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 pt-6 sm:px-6">
      <div className="grid gap-6 md:grid-cols-[180px_1fr] lg:grid-cols-[200px_1fr_340px] lg:gap-8">
        <div className="hidden aspect-[2/3] rounded-lg bg-plate md:block" />
        <div className="space-y-3">
          <div className="h-9 w-64 rounded bg-foreground/[0.06]" />
          <div className="h-4 w-48 rounded bg-foreground/[0.05]" />
          <div className="h-16 w-full max-w-xl rounded bg-foreground/[0.04]" />
        </div>
        <div className="h-[118px] rounded-lg bg-foreground/[0.04]" />
      </div>
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-lg bg-foreground/[0.04]" />
        ))}
      </div>
    </div>
  );
}
