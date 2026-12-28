import "server-only";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { PHOTO_BUCKET, PRIVATE_BUCKET } from "@/lib/photo-url";

const MAX_SIDE = 1400;
const FORMATS = new Set(["jpeg", "png", "webp"]);

function storage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Photos need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(url, key, { auth: { persistSession: false } }).storage;
}

/**
 * Re-encode an upload as a web-sized WebP. This proves it really is an image and drops everything
 * else in the file, including where the photo was taken. Null if it can't be read.
 */
export async function preparePhoto(input: Buffer) {
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 });
    if (!FORMATS.has((await image.metadata()).format ?? "")) return null;
    const { data, info } = await image
      .rotate() // apply the camera's orientation before it's dropped
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    return null;
  }
}

/** Store a prepared photo and return its path. Creates the bucket the first time. */
export async function storePhoto(data: Buffer, bucket = PHOTO_BUCKET) {
  const s = storage();
  const path = `${randomUUID()}.webp`;
  const put = () => s.from(bucket).upload(path, data, { contentType: "image/webp", cacheControl: "31536000" });
  let { error } = await put();
  if (error && /bucket not found/i.test(error.message)) {
    await s.createBucket(bucket, { public: bucket === PHOTO_BUCKET, fileSizeLimit: "5MB", allowedMimeTypes: ["image/webp"] });
    ({ error } = await put());
  }
  if (error) throw error;
  return path;
}

/** Delete stored files. The rows are already gone, so a failure is logged rather than shown. */
export async function removeStoredPhotos(paths: string[], bucket = PHOTO_BUCKET) {
  if (paths.length === 0) return;
  try {
    const { error } = await storage().from(bucket).remove(paths);
    if (error) throw error;
  } catch (err) {
    console.error("[photos] could not delete", paths, err);
  }
}

/** A file from the private bucket, or null. Check who's asking before calling this. */
export async function readPrivatePhoto(path: string) {
  const { data, error } = await storage().from(PRIVATE_BUCKET).download(path);
  if (error) console.error("[photos] private read", error);
  return data;
}
