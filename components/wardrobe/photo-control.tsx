"use client";

import { useRef, useState, useTransition } from "react";
import { Camera } from "lucide-react";
import { removePiecePhoto, uploadPiecePhoto } from "@/app/actions";
import { resizePhoto } from "@/lib/resize-photo";
import type { OwnPhoto } from "@/lib/data/types";

/** Add, replace or remove your photo of a piece you own. */
export function PhotoControl({ pieceId, name, photo }: { pieceId: string; name: string; photo: OwnPhoto | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    setError(null);
    startTransition(async () => {
      const small = await resizePhoto(file);
      if (!small) return setError("Your browser can't open that photo. Try a JPEG or PNG.");
      const form = new FormData();
      form.set("photo", small, "photo.jpg");
      const res = await uploadPiecePhoto(pieceId, form).catch(() => null);
      if (!res?.ok) setError(res?.error ?? "The upload didn't go through. Try again.");
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const res = await removePiecePhoto(pieceId);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/55">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={`Photo of your ${name}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so the same file can be picked again
          if (file) upload(file);
        }}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        className="inline-flex items-center gap-1 font-medium hover:text-foreground disabled:opacity-60"
      >
        <Camera className="h-3.5 w-3.5" aria-hidden />
        {pending ? "Saving…" : photo ? "Change photo" : "Add a photo"}
      </button>
      {photo && !pending && (
        <button type="button" onClick={remove} className="hover:text-foreground">
          Remove photo
        </button>
      )}
      {photo?.waiting && <span className="text-foreground/45">Only you can see this photo until it&apos;s approved.</span>}
      {error && (
        <span role="alert" className="w-full text-red-700 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
