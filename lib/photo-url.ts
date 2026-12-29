export const PHOTO_BUCKET = "piece-photos";

/** Public address of a stored photo. */
export const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;

/** Not public: files here are only served through /api/private-photos, which checks who's asking. */
export const PRIVATE_BUCKET = "private-photos";

const PRIVATE_PATH = "/api/private-photos/";
export const privatePhotoUrl = (id: string) => `${PRIVATE_PATH}${id}`;
export const isPrivatePhoto = (url: string) => url.startsWith(PRIVATE_PATH);

/** What a private photo's sourceUrl holds when nobody knows where it came from: nothing, so it can't pass for a link. */
export const NO_SOURCE = "";

/** The web address a pasted picture says it came from, or NO_SOURCE if it doesn't give a real one. */
export function sourceLink(link: unknown): string {
  if (typeof link !== "string" || link.length > 2000) return NO_SOURCE;
  // A picture copied out of a document can carry a file path or its own data instead.
  return /^https?:\/\//i.test(link) && URL.canParse(link) ? link : NO_SOURCE;
}
