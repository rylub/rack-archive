"use client";

import type { Ref } from "react";

/** The hidden file picker behind every "Add a photo" button. */
export function PhotoInput({ ref, name, onFile }: { ref: Ref<HTMLInputElement>; name: string; onFile: (file: File) => void }) {
  return (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      className="hidden"
      aria-label={`Photo of your ${name}`}
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // so the same file can be picked again
        if (file) onFile(file);
      }}
    />
  );
}
