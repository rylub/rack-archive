"use client";

import { useState, useTransition } from "react";
import { resolveReport } from "@/app/actions";

export function Resolve({ kind, id, options }: { kind: "fact" | "review"; id: string; options: { outcome: "accept" | "dismiss" | "remove"; label: string }[] }) {
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (done) return <span className="text-xs text-foreground/50">{done}</span>;
  return (
    <span className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.outcome}
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await resolveReport(kind, id, o.outcome);
              setDone(res.ok ? o.label + " ✓" : res.error);
            })
          }
          className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium hover:border-foreground/40 disabled:opacity-50"
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
