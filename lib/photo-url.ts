export const PHOTO_BUCKET = "piece-photos";

/** Public address of a stored photo. */
export const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;

/** Not public: files here are only served through /api/private-photos, which checks who's asking. */
export const PRIVATE_BUCKET = "private-photos";

const PRIVATE_PATH = "/api/private-photos/";
export const privatePhotoUrl = (id: string) => `${PRIVATE_PATH}${id}`;
export const isPrivatePhoto = (url: string) => url.startsWith(PRIVATE_PATH);
