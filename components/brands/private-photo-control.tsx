"use client";

import { useId, useState, useTransition } from "react";
import { Lock } from "lucide-react";
import { removePrivatePhoto } from "@/app/actions";
import { savePaste } from "@/components/admin/save-paste";
import { NOT_A_PICTURE, readLink, readPaste, type Paste } from "@/lib/pasted-photo";

/** Admin only: use a picture from the web as this piece's photo, for your eyes only. */
export function PrivatePhotoControl({ pieceId, saved }: { pieceId: string; saved: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  const run = (act: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
    startTransition(async () => {
      setError(null);
      const res = await act();
      if (res.ok) setText("");
      else setError(res.error);
    });
  const save = (paste: Paste | null) => (paste ? run(() => savePaste(pieceId, paste)) : setError(NOT_A_PICTURE));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(readLink(text));
      }}
      className="mt-3 rounded-md border border-dashed border-border p-2.5 text-xs text-foreground/55"
    >
      <label htmlFor={id} className="flex items-center gap-1.5 font-medium text-foreground/70">
        <Lock className="h-3 w-3" aria-hidden /> Private photo
      </label>
      <div className="mt-1.5 flex gap-1.5">
        <input
          id={id}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const paste = readPaste(e.clipboardData);
            // Pasting saves right away, except into a link that's being typed.
            if (pending || !paste || (text && "link" in paste)) return;
            e.preventDefault();
            save(paste);
          }}
          placeholder="Paste picture or link"
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-foreground"
        />
        <button type="submit" disabled={pending} className="rounded-md border border-border bg-surface px-2.5 font-medium text-foreground hover:border-foreground/40 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <div className="mt-1.5 flex justify-between gap-2">
        <p>Only you see it.</p>
        {saved && (
          <button type="button" disabled={pending} onClick={() => run(() => removePrivatePhoto(pieceId))} aria-label="Remove private photo" className="underline hover:text-foreground">
            Remove
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
