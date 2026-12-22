import Link from "next/link";
import { Score } from "@/components/brands/score";
import { Section } from "@/components/app/section";
import type { ReviewView } from "@/lib/data/types";
import { longDate } from "@/lib/format";
import { ReportReview } from "@/components/brands/report-review";

/** The latest written reviews of a brand. */
export function Reviews({ brandName, reviews }: { brandName: string; reviews: ReviewView[] }) {
  return (
    <Section title={`Reviews${reviews.length ? ` · ${reviews.length}` : ""}`}>
      {reviews.length === 0 ? (
        <p className="text-sm text-foreground/50">No one has reviewed {brandName} yet. Rate it above and add a few words.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => (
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
                  <Score value={r.rating} size="sm" />
                </span>
                <span className="flex items-center gap-3">
                  {longDate(r.date)}
                  <ReportReview ratingId={r.id} />
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/80">{r.review}</p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
