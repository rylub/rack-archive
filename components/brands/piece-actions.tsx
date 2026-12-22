"use client";

import { useState, useTransition } from "react";
import { SignInButton } from "@clerk/nextjs";
import { Check } from "lucide-react";
import { setPieceStatus } from "@/app/actions";
import { cn } from "@/lib/utils";

type Status = "OWNED" | "WISHLIST";

/** Own / Want for one piece. `initial` undefined means signed out. */
export function PieceActions({ pieceId, initial }: { pieceId: string; initial: Status | null | undefined }) {
  const [status, setStatus] = useState(initial ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (initial === undefined) {
    return (
      <SignInButton mode="modal">
        <button type="button" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-85">
          Sign in to log it
        </button>
      </SignInButton>
    );
  }

  function mark(next: Status) {
    const prev = status;
    const target = prev === next ? null : next;
    setStatus(target);
    setError(null);
    startTransition(async () => {
      const res = await setPieceStatus(pieceId, target);
      if (!res.ok) {
        setStatus(prev);
        setError(res.error);
      }
    });
  }

  const btn = (on: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50",
      on ? "border-foreground bg-foreground text-background" : "border-border bg-surface hover:border-foreground/40",
    );

  return (
    <div>
      <div className="flex gap-2">
        <button type="button" disabled={pending} aria-pressed={status === "OWNED"} onClick={() => mark("OWNED")} className={btn(status === "OWNED")}>
          {status === "OWNED" && <Check className="h-4 w-4" aria-hidden />} I own this
        </button>
        <button type="button" disabled={pending} aria-pressed={status === "WISHLIST"} onClick={() => mark("WISHLIST")} className={btn(status === "WISHLIST")}>
          {status === "WISHLIST" && <Check className="h-4 w-4" aria-hidden />} I want this
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
