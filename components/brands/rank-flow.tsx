"use client";

import { useRef, useState, useTransition } from "react";
import { getRankingList, placeBrand } from "@/app/actions";
import { BUCKETS, answer, compareIndex, isDone, maxQuestions, startSearch, type Bucket, type Search } from "@/lib/ranking";
import { cn } from "@/lib/utils";

export type Placed = { score: number; rank: number; of: number; category: string | null };

type Other = { id: string; name: string; bucket: Bucket };
type Phase =
  | { kind: "bucket" }
  | { kind: "compare"; bucket: Bucket; category: string | null; others: Other[]; search: Search; history: Search[] };

const choiceBtn =
  "flex min-h-24 flex-1 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-background p-3 text-center text-sm font-semibold transition-colors hover:border-foreground/50 disabled:opacity-50";

/**
 * Beli-style ranking: say how it was, then answer a few "which do you prefer?" questions
 * against brands you've already ranked in the same kind. The answers place it in your list.
 */
export function RankFlow({
  slug,
  name,
  onDone,
  onCancel,
}: {
  slug: string;
  name: string;
  onDone: (placed: Placed) => void;
  onCancel: () => void;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "bucket" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const list = useRef<{ category: string | null; others: Other[] } | null>(null);
  const kind = (c: string | null) => (c ? c.toLowerCase() : "other");

  function place(bucket: Bucket, beforeId: string | null) {
    setError(null);
    startTransition(async () => {
      const res = await placeBrand(slug, bucket, beforeId);
      if (res.ok && res.data) onDone(res.data);
      else setError(res.ok ? "Something went wrong." : res.error);
    });
  }

  function pickBucket(bucket: Bucket) {
    setError(null);
    startTransition(async () => {
      if (!list.current) {
        const res = await getRankingList(slug);
        if (!res.ok || !res.data) return setError(res.ok ? "Something went wrong." : res.error);
        list.current = res.data;
      }
      const others = list.current.others.filter((o) => o.bucket === bucket);
      if (others.length === 0) return place(bucket, null); // first in its bucket: nothing to compare
      setPhase({ kind: "compare", bucket, category: list.current.category, others, search: startSearch(others.length), history: [] });
    });
  }

  function choose(choice: "better" | "worse" | "tie") {
    if (phase.kind !== "compare") return;
    const next = answer(phase.search, choice);
    if (isDone(next)) return place(phase.bucket, phase.others[next.lo]?.id ?? null);
    setPhase({ ...phase, search: next, history: [...phase.history, phase.search] });
  }

  function undo() {
    if (phase.kind !== "compare") return;
    const prev = phase.history.at(-1);
    if (!prev) return setPhase({ kind: "bucket" });
    setPhase({ ...phase, search: prev, history: phase.history.slice(0, -1) });
  }

  return (
    <div className="rounded-lg border border-border bg-background p-4" role="group" aria-label={`Rank ${name}`}>
      {phase.kind === "bucket" ? (
        <>
          <p className="text-sm font-semibold">How was {name}?</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {BUCKETS.map((b) => (
              <button
                key={b.id}
                type="button"
                disabled={pending}
                onClick={() => pickBucket(b.id)}
                className={cn(choiceBtn, "min-h-20")}
              >
                {b.label}
                <span className="text-[11px] font-normal text-foreground/50">{b.hint}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold">Which do you prefer?</p>
          <p className="mt-0.5 text-xs text-foreground/50">
            Question {phase.history.length + 1} of up to {maxQuestions(phase.others.length)} · among {kind(phase.category)} you ranked
            &ldquo;{BUCKETS[phase.bucket].label.toLowerCase()}&rdquo;
          </p>
          <div className="mt-3 flex items-stretch gap-2">
            <button type="button" disabled={pending} onClick={() => choose("better")} className={choiceBtn}>
              {name}
            </button>
            <span className="self-center text-xs text-foreground/40">or</span>
            <button type="button" disabled={pending} onClick={() => choose("worse")} className={choiceBtn}>
              {phase.others[compareIndex(phase.search)].name}
            </button>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => choose("tie")}
            className="mt-2 w-full rounded-md py-2 text-xs font-medium text-foreground/55 transition-colors hover:text-foreground"
          >
            Too close to call
          </button>
        </>
      )}

      <div className="mt-2 flex items-center justify-between text-xs">
        <button type="button" onClick={phase.kind === "compare" ? undo : onCancel} disabled={pending} className="font-medium text-foreground/50 hover:text-foreground">
          {phase.kind === "compare" ? "← Back" : "Cancel"}
        </button>
        <span className="text-foreground/45" aria-live="polite">
          {error ?? (pending ? "Working…" : "")}
        </span>
      </div>
    </div>
  );
}
