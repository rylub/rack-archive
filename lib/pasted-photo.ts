// Works out what was pasted: a copied picture, or a link to one. Pure, so it's tested.
import { copiedImageLink } from "@/lib/html-images";
import { NO_SOURCE, sourceLink } from "@/lib/photo-url";

/** `source` is where the picture came from, or NO_SOURCE. */
export type Paste = { link: string } | { picture: File; source: string };

export const NOT_A_PICTURE = "Paste a picture, or a link that starts with https://";

/** A link someone typed or pasted. Search pages often give a preview's own data instead of a link: that's a picture. */
export function readLink(text: string): Paste | null {
  const link = text.trim();
  if (/^https:\/\/\S+$/i.test(link)) return { link };
  const [, type, data] = /^data:(image\/[\w.+-]+);base64,([a-z0-9+/=]+)$/i.exec(link) ?? [];
  if (!data) return null;
  try {
    return { picture: new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], "picture", { type }), source: NO_SOURCE };
  } catch {
    return null; // cut short
  }
}

/** The picture or link in a paste, or null if there's neither. */
export function readPaste(clipboard: Pick<DataTransfer, "files" | "getData"> | null): Paste | null {
  if (!clipboard) return null;
  const picture = [...clipboard.files].find((f) => f.type.startsWith("image/"));
  // With a picture, browsers also copy a scrap of HTML that has its link in it.
  if (picture) return { picture, source: sourceLink(copiedImageLink(clipboard.getData("text/html"))) };
  return readLink(clipboard.getData("text/plain"));
}
