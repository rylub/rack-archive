-- Members' photos of pieces they own. Files live in Supabase Storage; an admin approves each before others see it.
CREATE TYPE "PhotoStatus" AS ENUM ('PENDING', 'APPROVED');

CREATE TABLE "PiecePhoto" (
    "id" TEXT NOT NULL,
    "pieceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "status" "PhotoStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PiecePhoto_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PiecePhoto_userId_pieceId_key" ON "PiecePhoto"("userId", "pieceId");
CREATE INDEX "PiecePhoto_pieceId_status_idx" ON "PiecePhoto"("pieceId", "status");
CREATE INDEX "PiecePhoto_status_createdAt_idx" ON "PiecePhoto"("status", "createdAt");
ALTER TABLE "PiecePhoto" ADD CONSTRAINT "PiecePhoto_pieceId_fkey" FOREIGN KEY ("pieceId") REFERENCES "Piece"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PiecePhoto" ADD CONSTRAINT "PiecePhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PiecePhoto" ENABLE ROW LEVEL SECURITY;
