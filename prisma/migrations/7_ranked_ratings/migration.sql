-- Brand ratings become a 0–10 score from ranking brands against each other.
ALTER TABLE "BrandRating" ADD COLUMN "bucket" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "BrandRating" ADD COLUMN "rankKey" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Existing star ratings become the starting ranking: 4+ stars loved, 2.5+ fine, else not for me.
-- Higher stars sort first; older ratings win ties. All the SET expressions read the old values.
UPDATE "BrandRating" SET
  "bucket" = CASE WHEN "rating" >= 4 THEN 0 WHEN "rating" >= 2.5 THEN 1 ELSE 2 END,
  "rankKey" = -("rating" * 2) + EXTRACT(EPOCH FROM "createdAt") / 1e10,
  "rating" = "rating" * 2;

CREATE INDEX "BrandRating_brandId_idx" ON "BrandRating"("brandId");
