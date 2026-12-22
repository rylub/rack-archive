-- Brand facts (labelled estimates) and an ordered catalogue of signature pieces.
ALTER TABLE "Brand" ADD COLUMN "fastFashion" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "madeIn" TEXT,
ADD COLUMN "ecoScore" INTEGER,
ADD COLUMN "ecoNote" TEXT;

ALTER TABLE "Piece" ADD COLUMN "position" INTEGER;

CREATE INDEX "Piece_brandId_idx" ON "Piece"("brandId");
