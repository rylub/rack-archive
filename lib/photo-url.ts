export const PHOTO_BUCKET = "piece-photos";

/** Public address of a stored photo. */
export const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
