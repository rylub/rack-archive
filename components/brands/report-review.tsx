"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { reportReview } from "@/app/actions";

const REASONS = ["Spam or advertising", "Abusive or hateful", "Not about this brand", "Fake or misleading"];

/** Small "Report" control on a review: pick a reason, it goes to moderation. */
export function ReportReview({ ratingId }: { ratingId: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(reason: string) {
    startTransition(async () => {
      const res = await reportReview(ratingId, reason);
      setDone(res.ok ? "Reported. Thanks." : res.error);
      setOpen(false);
    });
  }

  if (done) return <span className="text-[11px] text-foreground/65">{done}</span>;
  return (
    <span className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-[11px] text-foreground/65 hover:text-foreground"
      >
        <Flag className="h-3 w-3" aria-hidden /> Report
      </button>
      {open && (
        <span className="absolute right-0 top-5 z-10 w-52 rounded-md border border-border bg-popover p-1 shadow-lg">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              disabled={pending}
              onClick={() => send(r)}
              className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-foreground/5"
            >
              {r}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
