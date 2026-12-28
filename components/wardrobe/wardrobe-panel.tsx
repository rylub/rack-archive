"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { addPiece, removePiece, setPieceStatus, updatePiece, type PieceInput } from "@/app/actions";
import { PieceForm } from "@/components/wardrobe/piece-form";
import { PieceImage } from "@/components/brands/piece-image";
import { PhotoControl } from "@/components/wardrobe/photo-control";
import { WearControls } from "@/components/wardrobe/wear-controls";
import { StarRating } from "@/components/ui/star-rating";
import { FIT_LABELS } from "@/lib/data/pieces";
import { shopLinks } from "@/lib/shop";
import type { PieceView } from "@/lib/data/types";

const linkCls = "text-xs font-medium text-foreground/50 transition-colors hover:text-foreground";

function Verdict({ p }: { p: PieceView }) {
  if (p.status === "WISHLIST") return <p className="text-xs text-foreground/50">Wanted</p>;
  const bits = [
    p.fit && FIT_LABELS[p.fit],
    p.quality !== null && `quality ${p.quality.toFixed(1)}`,
    p.wouldBuyAgain !== null && (p.wouldBuyAgain ? "would buy again" : "wouldn't buy again"),
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {p.rating !== null ? (
        <span className="text-foreground/70">
          <StarRating value={p.rating} readonly size="sm" />
        </span>
      ) : (
        <span className="text-xs text-foreground/45">Owned · not rated yet</span>
      )}
      {bits.length > 0 && <span className="text-xs text-foreground/55">{bits.join(" · ")}</span>}
    </div>
  );
}

/**
 * A member's pieces. On a brand page (`brand` given) it also logs new pieces;
 * in the archive it lists everything, with the house beside each piece.
 */
export function WardrobePanel({
  pieces,
  brand,
  hideAdd = false,
}: {
  pieces: PieceView[];
  brand?: { slug: string; name: string };
  /** On brand pages the piece grid already adds pieces. */
  hideAdd?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The server re-renders this route after each action, so `pieces` arrives fresh.
  function run(task: () => Promise<{ ok: boolean; error?: string }>, done: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await task();
      if (res.ok) done();
      else setError(res.error ?? "Something went wrong.");
    });
  }

  const add = (input: PieceInput) => run(() => addPiece(brand!.slug, input), () => setAdding(false));
  const save = (id: string, input: PieceInput) => run(() => updatePiece(id, input), () => setEditing(null));
  const remove = (id: string) => run(() => removePiece(id), () => setEditing(null));
  const gotIt = (id: string) => run(() => setPieceStatus(id, "OWNED"), () => {});

  return (
    <div>
      {pieces.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {pieces.map((p) => (
            <li key={p.id} className="px-4 py-3">
              {editing === p.id ? (
                <PieceForm
                  initial={p}
                  submitLabel="Save changes"
                  pending={pending}
                  onSubmit={(input) => save(p.id, input)}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <div className="flex min-w-0 gap-3">
                    {(p.photo || p.privatePhoto) && (
                      <PieceImage photo={p.photo?.url ?? p.privatePhoto} name={p.name} sizes="64px" className="h-20 w-16 shrink-0 rounded-md ring-1 ring-border" />
                    )}
                    <div className="min-w-0">
                      <Link href={`/pieces/${p.id}`} className="text-sm font-medium hover:underline">
                        {p.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-foreground/50">
                        {!brand && (
                          <>
                            <Link href={`/brands/${p.brandSlug}`} className="underline-offset-4 hover:underline">
                              {p.brandName}
                            </Link>
                            {" · "}
                          </>
                        )}
                        {p.category}
                      </p>
                      <div className="mt-1.5">
                        <Verdict p={p} />
                    </div>
                    {p.status === "OWNED" && p.wears !== undefined && (
                      <WearControls
                        pieceId={p.id}
                        wears={p.wears}
                        woreToday={p.woreToday ?? false}
                        lastWorn={p.lastWorn ?? null}
                        price={p.price ?? null}
                        size={p.size ?? null}
                      />
                    )}
                    {p.status === "OWNED" && p.photo !== undefined && <PhotoControl pieceId={p.id} name={p.name} photo={p.photo} />}
                    {p.status === "WISHLIST" && (
                      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/50">
                        <span>Where to buy:</span>
                        {shopLinks(p.brandName, p.name).map((l) => (
                          <a
                            key={l.label}
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="font-medium underline-offset-4 hover:text-foreground hover:underline"
                          >
                            {l.used ? `${l.label} (used)` : l.label}
                          </a>
                        ))}
                      </p>
                    )}
                    {p.review && (
                      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-foreground/65">
                        &ldquo;{p.review}&rdquo;
                      </p>
                    )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-4 sm:pt-0.5">
                    {p.status === "WISHLIST" && (
                      <button type="button" onClick={() => gotIt(p.id)} disabled={pending} className={`${linkCls} !text-foreground`}>
                        Got it
                      </button>
                    )}
                    <button type="button" onClick={() => setEditing(p.id)} className={linkCls}>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      disabled={pending}
                      className={linkCls}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {brand &&
        !hideAdd &&
        (adding ? (
          <div className="mt-4 rounded-lg border border-border bg-surface p-4">
            <PieceForm submitLabel="Add to wardrobe" pending={pending} onSubmit={add} onCancel={() => setAdding(false)} />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-3 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium transition-colors hover:border-foreground/40"
          >
            {pieces.length ? "Log another piece" : `Log a piece from ${brand.name}`}
          </button>
        ))}

      <p className="mt-2 min-h-4 text-xs text-foreground/50" aria-live="polite">
        {error ?? (pending ? "Saving…" : "")}
      </p>
    </div>
  );
}
