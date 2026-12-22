-- Price paid on owned pieces, wear log, fact corrections, review reports.
ALTER TABLE "UserPiece" ADD COLUMN "price" INTEGER;

CREATE TABLE "Wear" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pieceId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Wear_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Wear_userId_pieceId_day_key" ON "Wear"("userId", "pieceId", "day");
CREATE INDEX "Wear_userId_day_idx" ON "Wear"("userId", "day");
CREATE INDEX "Wear_pieceId_idx" ON "Wear"("pieceId");
ALTER TABLE "Wear" ADD CONSTRAINT "Wear_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Wear" ADD CONSTRAINT "Wear_pieceId_fkey" FOREIGN KEY ("pieceId") REFERENCES "Piece"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FactReport" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "userId" TEXT,
    "field" TEXT NOT NULL,
    "suggestion" TEXT NOT NULL,
    "source" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FactReport_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FactReport_status_createdAt_idx" ON "FactReport"("status", "createdAt");
ALTER TABLE "FactReport" ADD CONSTRAINT "FactReport_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FactReport" ADD CONSTRAINT "FactReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ReviewReport" (
    "id" TEXT NOT NULL,
    "ratingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReviewReport_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReviewReport_ratingId_userId_key" ON "ReviewReport"("ratingId", "userId");
CREATE INDEX "ReviewReport_status_createdAt_idx" ON "ReviewReport"("status", "createdAt");
ALTER TABLE "ReviewReport" ADD CONSTRAINT "ReviewReport_ratingId_fkey" FOREIGN KEY ("ratingId") REFERENCES "BrandRating"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReviewReport" ADD CONSTRAINT "ReviewReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
