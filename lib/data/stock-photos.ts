// Openly licensed photos of catalogue pieces, by piece id. The files are in public/pieces/<id>.webp.
// Only licences that allow cropping and commercial use (CC0, public domain, CC BY, CC BY-SA), and the credit must be shown.
import photos from "./stock-photos.json";

export type StockPhoto = {
  title: string;
  /** Photographer, as they asked to be credited. */
  by: string;
  /** Where the original is. */
  source: string;
  license: string;
  licenseUrl: string;
  width: number;
  height: number;
};

export const STOCK_PHOTOS: Record<string, StockPhoto> = photos;

export const stockPhotoUrl = (pieceId: string) => (Object.hasOwn(STOCK_PHOTOS, pieceId) ? `/pieces/${pieceId}.webp` : null);
