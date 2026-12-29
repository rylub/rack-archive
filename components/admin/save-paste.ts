import { savePrivatePhoto, uploadPrivatePhoto } from "@/app/actions";
import type { Paste } from "@/lib/pasted-photo";
import { resizePhoto } from "@/lib/resize-photo";

/** Saves a pasted picture or link as the admin's own photo of a piece or drop. A lost connection comes back as an error to show. */
export async function savePaste(key: string, paste: Paste, redraw?: boolean): ReturnType<typeof savePrivatePhoto> {
  try {
    if ("link" in paste) return await savePrivatePhoto(key, paste.link, redraw);
    const small = await resizePhoto(paste.picture);
    if (!small) return { ok: false, error: "Your browser can't open that picture. Try another one." };
    const form = new FormData();
    form.set("photo", small, "photo.jpg");
    form.set("source", paste.source);
    return await uploadPrivatePhoto(key, form, redraw);
  } catch {
    return { ok: false, error: "That didn't go through. Reload the page and try again." };
  }
}
