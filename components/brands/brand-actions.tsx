"use client";

import { useState, useTransition } from "react";
import { SignInButton } from "@clerk/nextjs";
import { Heart } from "lucide-react";
import { Score } from "@/components/brands/score";
import { RankFlow, type Placed } from "@/components/brands/rank-flow";
import { clearBrandRating, saveBrandReview, setFollowing } from "@/app/actions";
import type { ViewerBrandState } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const MAX_REVIEW = 1200;
const textBtn = "text-xs font-medium text-foreground/50 transition-colors hover:text-foreground";

/** Like a brand, rank it against others in its kind, and review it. Liked brands fill the member's folders. */
export function BrandActions({ slug, name, initial }: { slug: string; name: string; initial: ViewerBrandState }) {
  const [rating, setRating] = useState(initial.rating ?? 0);
  const [rank, setRank] = useState(initial.rank);
  const [ranking, setRanking] = useState(false);
  const [review, setReview] = useState(initial.review ?? "");
  const [draft, setDraft] = useState(initial.review ?? "");
  const [editing, setEditing] = useState(false);
  const [liked, setLiked] = useState(initial.following);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!initial.signedIn) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4">
        <p className="text-sm text-foreground/60">Like {name}, rank it against other brands and log the pieces you own.</p>
        <SignInButton mode="modal">
          <button
            type="button"
            className="mt-3 w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85"
          >
            Sign in to log it
          </button>
        </SignInButton>
      </div>
    );
  }

  function run(task: () => Promise<{ ok: boolean; error?: string }>, rollback: () => void, done?: string) {
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const res = await task();
      if (!res.ok) {
        rollback();
        setError(res.error ?? "Something went wrong.");
      } else if (done) {
        setStatus(done);
      }
    });
  }

  function placed(p: Placed) {
    setRating(p.score);
    setRank({ place: p.rank, of: p.of, category: p.category });
    setRanking(false);
    setStatus(`Ranked #${p.rank} of ${p.of}.`);
  }

  function clear() {
    const prev = { rating, rank, review };
    setRating(0);
    setRank(null);
    setReview("");
    setDraft("");
    setEditing(false);
    run(
      () => clearBrandRating(slug),
      () => {
        setRating(prev.rating);
        setRank(prev.rank);
        setReview(prev.review);
      },
    );
  }

  function saveReview(text: string) {
    const prev = review;
    setReview(text.trim());
    setEditing(false);
    run(
      () => saveBrandReview(slug, text),
      () => {
        setReview(prev);
        setEditing(true);
      },
      text.trim() ? "Review saved." : "Review removed.",
    );
  }

  function toggleLike() {
    const next = !liked;
    setLiked(next);
    run(() => setFollowing(slug, next), () => setLiked(!next), next ? "Added to your folders." : undefined);
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4">
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={liked}
          className="flex w-14 flex-col items-center gap-1 text-[11px] font-medium text-foreground/60 transition-colors hover:text-foreground"
        >
          <Heart className={cn("h-7 w-7 transition", liked && "fill-current text-foreground")} strokeWidth={1.5} />
          {liked ? "Liked" : "Like"}
        </button>
        <div className="border-l border-border pl-4">
          {rating > 0 ? (
            <div className="flex items-center gap-3">
              <Score value={rating} size="lg" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {rank ? `#${rank.place} of ${rank.of}` : "Ranked"}
                  {rank?.category ? <span className="font-normal text-foreground/55"> in {rank.category}</span> : null}
                </p>
                <div className="mt-0.5 flex gap-3">
                  <button type="button" onClick={() => setRanking(true)} className={textBtn}>
                    Re-rank
                  </button>
                  <button type="button" onClick={clear} className={textBtn}>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-[11px] font-medium text-foreground/60">Your ranking</p>
              <button
                type="button"
                onClick={() => setRanking(true)}
                className="mt-1 rounded-md bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85"
              >
                Rank it
              </button>
            </div>
          )}
        </div>
      </div>

      {ranking && (
        <div className="mt-4">
          <RankFlow slug={slug} name={name} onDone={placed} onCancel={() => setRanking(false)} />
        </div>
      )}

      {rating > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          {editing ? (
            <div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value.slice(0, MAX_REVIEW))}
                rows={4}
                autoFocus
                placeholder={`What should someone know about ${name}? Fit, quality, the piece that won you over…`}
                className="w-full resize-none rounded-md border border-border bg-background p-3 text-sm leading-relaxed outline-none placeholder:text-foreground/35 focus:border-foreground/40"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs tabular-nums text-foreground/40">
                  {draft.length}/{MAX_REVIEW}
                </span>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(review);
                      setEditing(false);
                    }}
                    className={textBtn}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => saveReview(draft)}
                    disabled={pending}
                    className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-40"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          ) : review ? (
            <figure>
              <blockquote className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">{review}</blockquote>
              <div className="mt-2 flex gap-4">
                <button type="button" onClick={() => setEditing(true)} className={textBtn}>
                  Edit review
                </button>
                <button type="button" onClick={() => saveReview("")} className={textBtn}>
                  Remove
                </button>
              </div>
            </figure>
          ) : (
            <button type="button" onClick={() => setEditing(true)} className={cn(textBtn, "text-sm")}>
              + Add a review
            </button>
          )}
        </div>
      )}

      <p className="mt-3 min-h-4 text-xs text-foreground/50" aria-live="polite">
        {error ?? (pending ? "Saving…" : (status ?? ""))}
      </p>
    </div>
  );
}

export function BrandActionsSkeleton() {
  return <div className="h-[118px] animate-pulse rounded-lg border border-border bg-surface" />;
}
