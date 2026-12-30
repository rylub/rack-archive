"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { importRankings } from "@/app/actions";
import { primaryBtn } from "@/components/app/section";

const EXAMPLE = `# Loved
A.P.C.
Acne Studios
Carhartt WIP
# Fine
Levi's
# Not for me
Zara`;

export function ImportForm() {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ added: number; alreadyRanked: string[]; unmatched: string[] } | null>(null);

  function submit() {
    setError(null);
    start(async () => {
      const res = await importRankings(text);
      if (res.ok && res.data) setDone(res.data);
      else if (!res.ok) setError(res.error);
    });
  }

  if (done) {
    return (
      <div className="rounded-lg border border-border bg-surface p-6">
        <p className="text-lg font-semibold">
          {done.added > 0 ? `${done.added} ${done.added === 1 ? "brand" : "brands"} ranked.` : "Nothing new to rank."}
        </p>
        {done.alreadyRanked.length > 0 && (
          <p className="mt-2 text-sm text-foreground/70">
            Already ranked, left as they were: {done.alreadyRanked.join(", ")}.
          </p>
        )}
        {done.unmatched.length > 0 && (
          <div className="mt-3 rounded-md border border-border bg-background p-3 text-sm">
            <p className="font-medium">Couldn&apos;t find {done.unmatched.length} in the archive:</p>
            <p className="mt-1 text-foreground/70">{done.unmatched.join(", ")}</p>
            <p className="mt-2 text-xs text-foreground/65">Check the spelling against the brand&apos;s name on the Brands page, then import just those again.</p>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/collection#ratings" className={primaryBtn}>
            See my rankings
          </Link>
          <button type="button" onClick={() => { setDone(null); setText(""); }} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-foreground/40">
            Import more
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="import-text" className="text-sm font-medium">
        Your brands, best first
      </label>
      <textarea
        id="import-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        placeholder={EXAMPLE}
        className="mt-2 w-full rounded-lg border border-border bg-surface p-3 font-mono text-sm outline-none focus:border-foreground/50"
      />
      <p className="mt-2 text-xs leading-relaxed text-foreground/70">
        One brand per line. Numbers and bullets are fine. Add <span className="font-mono">#&nbsp;Fine</span> or{" "}
        <span className="font-mono">#&nbsp;Not for me</span> lines to start a new group; everything above them counts as &ldquo;Loved it&rdquo;.
        Brands you&apos;ve already ranked are left alone. Up to 150 at a time.
      </p>
      <div className="mt-4 flex items-center gap-4">
        <button type="button" onClick={submit} disabled={pending || !text.trim()} className={`${primaryBtn} disabled:opacity-50`}>
          {pending ? "Importing…" : "Import my ranking"}
        </button>
        <span className="min-h-4 text-xs text-red-700 dark:text-red-400" aria-live="polite">
          {error}
        </span>
      </div>
    </div>
  );
}
