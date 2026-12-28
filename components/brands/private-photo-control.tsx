"use client";

import { useState, useTransition } from "react";
import { Lock } from "lucide-react";
import { removePrivatePhoto, savePrivatePhoto } from "@/app/actions";

/** Admin only: use a picture from the web as this piece's photo, for your eyes only. */
export function PrivatePhotoControl({ pieceId, saved }: { pieceId: string; saved: boolean }) {
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (act: () => ReturnType<typeof savePrivatePhoto>) =>
    startTransition(async () => {
      setError(null);
      const res = await act();
      if (res.ok) setLink("");
      else setError(res.error);
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => savePrivatePhoto(pieceId, link));
      }}
      className="mt-3 rounded-md border border-dashed border-border p-2.5 text-xs text-foreground/55"
    >
      <label htmlFor="private-photo" className="flex items-center gap-1.5 font-medium text-foreground/70">
        <Lock className="h-3 w-3" aria-hidden /> Private photo link
      </label>
      <div className="mt-1.5 flex gap-1.5">
        <input
          id="private-photo"
          type="url"
          required
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://…"
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-foreground"
        />
        <button type="submit" disabled={pending} className="rounded-md border border-border bg-surface px-2.5 font-medium text-foreground hover:border-foreground/40 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <p className="mt-1.5">
        Only you see it.
        {saved && (
          <button type="button" disabled={pending} onClick={() => run(() => removePrivatePhoto(pieceId))} className="ml-2 underline hover:text-foreground">
            Remove private photo
          </button>
        )}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
