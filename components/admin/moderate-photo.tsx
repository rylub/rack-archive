"use client";

import { useState, useTransition } from "react";
import { moderatePhoto } from "@/app/actions";

const btn = "rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium hover:border-foreground/40 disabled:opacity-50";

export function ModeratePhoto({ id, waiting }: { id: string; waiting: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const act = (outcome: "approve" | "remove") =>
    startTransition(async () => {
      const res = await moderatePhoto(id, outcome);
      setError(res.ok ? null : res.error);
    });
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {waiting && (
        <button type="button" disabled={pending} onClick={() => act("approve")} className={btn}>
          Approve
        </button>
      )}
      <button type="button" disabled={pending} onClick={() => act("remove")} className={btn}>
        Delete
      </button>
      {error && <span className="text-xs text-foreground/70">{error}</span>}
    </div>
  );
}
