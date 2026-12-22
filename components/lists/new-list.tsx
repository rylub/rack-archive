"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createList } from "@/app/actions";

/** Start a list from Your Archive, then go straight to it. */
export function NewList() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createList(title, note);
      if (res.ok && res.data) router.push(`/lists/${res.data}`);
      else if (!res.ok) setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={80}
        placeholder="Title — e.g. Quiet tailoring"
        aria-label="List title"
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground/35 focus:border-foreground/50"
      />
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={400}
        rows={2}
        placeholder="A line on what ties them together (optional)"
        aria-label="List note"
        className="w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground/35 focus:border-foreground/50"
      />
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || !title.trim()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-40"
        >
          {pending ? "Creating…" : "Create list"}
        </button>
        {error && <p className="text-xs text-red-700 dark:text-red-400">{error}</p>}
      </div>
    </form>
  );
}
