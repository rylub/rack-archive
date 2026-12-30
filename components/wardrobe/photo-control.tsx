"use client";

import { useRef } from "react";
import { SignInButton } from "@clerk/nextjs";
import { Camera } from "lucide-react";
import { removePiecePhoto } from "@/app/actions";
import { PhotoInput } from "@/components/wardrobe/photo-input";
import { usePhotoUpload } from "@/components/wardrobe/use-photo-upload";
import type { OwnPhoto } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const bigBtn =
  "inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/40 disabled:opacity-60";

/** Add, replace or remove your photo of a piece. `big` is the full-width button under a piece's picture. */
export function PhotoControl({
  pieceId,
  name,
  photo,
  big = false,
  signedIn = true,
}: {
  pieceId: string;
  name: string;
  photo: OwnPhoto | null;
  big?: boolean;
  signedIn?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { upload, error, setError, pending, startTransition } = usePhotoUpload(pieceId);

  if (!signedIn) {
    return (
      <SignInButton mode="modal">
        <button type="button" className={bigBtn}>
          <Camera className="h-4 w-4" aria-hidden /> Own it? Add a photo
        </button>
      </SignInButton>
    );
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const res = await removePiecePhoto(pieceId);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/70">
      <PhotoInput ref={input} name={name} onFile={upload} />
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        className={big ? bigBtn : "inline-flex items-center gap-1 font-medium hover:text-foreground disabled:opacity-60"}
      >
        <Camera className={big ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden />
        {pending ? "Saving…" : photo ? "Change photo" : "Add a photo"}
      </button>
      {photo && !pending && (
        <button type="button" onClick={remove} className="hover:text-foreground">
          Remove photo
        </button>
      )}
      {photo?.waiting && <span className={cn("text-foreground/65", big && "w-full")}>Only you can see this photo until it&apos;s approved.</span>}
      {error && (
        <span role="alert" className="w-full text-red-700 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
