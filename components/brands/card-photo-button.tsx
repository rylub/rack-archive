"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { PhotoInput } from "@/components/wardrobe/photo-input";
import { usePhotoUpload } from "@/components/wardrobe/use-photo-upload";

/** "Add photo" on the corner of a piece's picture in the brand grid. */
export function CardPhotoButton({ pieceId, name, onDone }: { pieceId: string; name: string; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState(false);
  const { upload, error, pending } = usePhotoUpload(pieceId, () => {
    setSent(true);
    onDone();
  });
  return (
    <>
      <PhotoInput ref={input} name={name} onFile={upload} />
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground/75 hover:text-foreground disabled:opacity-60"
      >
        <Camera className="h-3 w-3" aria-hidden />
        {pending ? (
          "Saving…"
        ) : sent ? (
          "Sent for approval"
        ) : (
          <span>
            Add photo<span className="sr-only"> of your {name}</span>
          </span>
        )}
      </button>
      {error && (
        <span role="alert" className="absolute inset-x-1.5 top-1.5 rounded bg-background/95 px-2 py-1 text-[11px] text-red-700 dark:text-red-400">
          {error}
        </span>
      )}
    </>
  );
}
