"use client";

import { useState, useTransition } from "react";
import { uploadPiecePhoto } from "@/app/actions";
import { resizePhoto } from "@/lib/resize-photo";

/** Shrinks and uploads a photo of a piece. Uploading also marks the piece as owned. */
export function usePhotoUpload(pieceId: string, onDone?: () => void) {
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
      if (res?.ok) onDone?.();
      else setError(res?.error ?? "The upload didn't go through. Try again.");
    });
  }

  return { upload, error, setError, pending, startTransition };
}
