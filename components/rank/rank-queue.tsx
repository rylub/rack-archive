"use client";

import { useState } from "react";
import Link from "next/link";
import { RankFlow, type Placed } from "@/components/brands/rank-flow";
import { Score } from "@/components/brands/score";
import { Plate } from "@/components/brands/plate";
import { primaryBtn, secondaryBtn } from "@/components/app/section";

type Item = { slug: string; name: string; category: string | null };

/** Walks through brands you've liked but not ranked, one at a time. Skipping is fine. */
export function RankQueue({ items: initialItems }: { items: Item[] }) {
  // Ranking a brand refreshes the page's data, which drops it from the list. Keep the list we
  // started with, or the position would skip the next brand.
  const [items] = useState(initialItems);
  const [i, setI] = useState(0);
  const [result, setResult] = useState<Placed | null>(null);
  const [done, setDone] = useState(0);
  const item = items[i];

  function next() {
    setResult(null);
    setI((n) => n + 1);
  }

  if (!item) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-lg font-semibold">{done > 0 ? `Nice: ${done} ${done === 1 ? "brand" : "brands"} ranked.` : "That's the list."}</p>
        <p className="mt-1 text-sm text-foreground/70">Your rankings are on your collection page, and you can share them from there.</p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/collection#ratings" className={primaryBtn}>
            See my rankings
          </Link>
          <Link href="/brands" className={secondaryBtn}>
            Browse more brands
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs text-foreground/65">
        <span>
          Brand {i + 1} of {items.length}
        </span>
        <div className="flex gap-1" aria-hidden>
          {items.map((_, n) => (
            <span key={n} className={`h-1.5 w-6 rounded-full ${n < i ? "bg-foreground/70" : n === i ? "bg-foreground/35" : "bg-foreground/12"}`} />
          ))}
        </div>
      </div>

      <div className="mb-4 flex items-center gap-4 rounded-lg border border-border bg-surface p-4">
        <Plate name={item.name} size="xs" className="aspect-[2/3] w-14 rounded-md ring-1 ring-border" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{item.name}</p>
          <p className="text-xs text-foreground/65">{item.category ?? "Other"}</p>
        </div>
      </div>

      {result ? (
        <div className="rounded-lg border border-border bg-background p-4 text-center">
          <Score value={result.score} size="lg" />
          <p className="mt-2 text-sm font-semibold">
            #{result.rank} of {result.of}
            {result.category ? <span className="font-normal text-foreground/70"> in {result.category}</span> : null}
          </p>
          <button type="button" onClick={next} className={`${primaryBtn} mt-4`}>
            {i + 1 < items.length ? "Next brand" : "Finish"}
          </button>
        </div>
      ) : (
        <>
          <RankFlow
            key={item.slug}
            slug={item.slug}
            name={item.name}
            onDone={(p) => {
              setDone((n) => n + 1);
              setResult(p);
            }}
            onCancel={next}
          />
          <button type="button" onClick={next} className="mt-3 text-xs font-medium text-foreground/65 hover:text-foreground">
            Skip this one →
          </button>
        </>
      )}
    </div>
  );
}
