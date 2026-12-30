"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { Check, Plus } from "lucide-react";
import { addPiece, setPieceStatus, type PieceInput } from "@/app/actions";
import { PieceForm } from "@/components/wardrobe/piece-form";
import { CardPhotoButton } from "@/components/brands/card-photo-button";
import { PieceImage } from "@/components/brands/piece-image";
import type { CataloguePiece } from "@/lib/data/types";
import { cn } from "@/lib/utils";

type Status = "OWNED" | "WISHLIST";

function ToggleBtn({
  on,
  onClick,
  disabled,
  children,
  label,
}: {
  on: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      aria-label={label}
      className={cn(
        "inline-flex flex-1 items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
        on
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background text-foreground/70 hover:border-foreground/40 hover:text-foreground",
      )}
    >
      {on && <Check className="h-3 w-3" aria-hidden />}
      {children}
    </button>
  );
}

/**
 * A brand's pieces as a grid. Members mark each one Own or Want; visitors see counts.
 * `mine` is null when signed out.
 */
export function PieceCatalogue({
  pieces,
  mine,
  brand,
}: {
  pieces: CataloguePiece[];
  mine: Record<string, Status> | null;
  brand: { slug: string; name: string };
}) {
  // The member's unsaved or just-saved choices, layered over what the server sent.
  const [overrides, setOverrides] = useState<Record<string, Status | null>>({});
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const signedIn = mine !== null;
  const statusOf = (id: string): Status | null => (id in overrides ? overrides[id] : (mine?.[id] ?? null));

  function mark(p: CataloguePiece, next: Status) {
    const prev = statusOf(p.id);
    const target = prev === next ? null : next;
    setOverrides((o) => ({ ...o, [p.id]: target }));
    setError(null);
    startTransition(async () => {
      const res = await setPieceStatus(p.id, target);
      if (!res.ok) {
        setOverrides((o) => ({ ...o, [p.id]: prev }));
        setError(res.error);
      }
    });
  }

  function add(input: PieceInput) {
    setError(null);
    startTransition(async () => {
      const res = await addPiece(brand.slug, input);
      if (res.ok) setAdding(false);
      else setError(res.error);
    });
  }

  // Counts include the viewer's server-side state; adjust for their unsaved toggles.
  const count = (p: CataloguePiece, s: Status) => {
    const base = s === "OWNED" ? p.owners : p.wanters;
    const was = mine?.[p.id] === s ? 1 : 0;
    const now = statusOf(p.id) === s ? 1 : 0;
    return base - was + now;
  };

  return (
    <div>
      {pieces.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-foreground/65">
          No pieces from {brand.name} yet. Add the first one.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pieces.map((p) => {
            const owners = count(p, "OWNED");
            const wanters = count(p, "WISHLIST");
            return (
              <li key={p.id} className="flex flex-col rounded-lg border border-border bg-surface p-2.5">
                <div className="relative">
                  <Link href={`/pieces/${p.id}`} tabIndex={-1} aria-hidden>
                    <PieceImage photo={p.photo} name={p.name} sizes="(min-width: 1024px) 300px, 50vw" className="aspect-[4/3] w-full rounded-md" />
                  </Link>
                  {signedIn && (
                    <CardPhotoButton pieceId={p.id} name={p.name} onDone={() => setOverrides((o) => ({ ...o, [p.id]: "OWNED" }))} />
                  )}
                </div>
                <Link href={`/pieces/${p.id}`} className="group block">
                  <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug group-hover:underline">{p.name}</p>
                </Link>
                <p className="mt-0.5 text-xs text-foreground/65">
                  {[p.category, owners > 0 && `${owners} own`, wanters > 0 && `${wanters} want`].filter(Boolean).join(" · ")}
                </p>
                <div className="mt-auto flex gap-1.5 pt-2.5">
                  {signedIn ? (
                    <>
                      <ToggleBtn
                        on={statusOf(p.id) === "OWNED"}
                        onClick={() => mark(p, "OWNED")}
                        label={`I own the ${p.name}`}
                      >
                        Own
                      </ToggleBtn>
                      <ToggleBtn
                        on={statusOf(p.id) === "WISHLIST"}
                        onClick={() => mark(p, "WISHLIST")}
                        label={`I want the ${p.name}`}
                      >
                        Want
                      </ToggleBtn>
                    </>
                  ) : (
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium text-foreground/70 hover:border-foreground/40"
                      >
                        Own it? Sign in
                      </button>
                    </SignInButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {signedIn &&
        (adding ? (
          <div className="mt-4 rounded-lg border border-border bg-surface p-4">
            <PieceForm submitLabel="Add piece" pending={pending} onSubmit={add} onCancel={() => setAdding(false)} />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/70 transition-colors hover:text-foreground"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add a piece that isn&apos;t listed
          </button>
        ))}

      <p className="mt-2 min-h-4 text-xs text-foreground/65" aria-live="polite">
        {error ?? (pending ? "Saving…" : "")}
      </p>
    </div>
  );
}
