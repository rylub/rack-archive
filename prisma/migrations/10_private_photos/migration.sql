-- An admin's own reference photos, saved from links. Only the member who saved one is ever shown it.
CREATE TABLE "PrivatePhoto" (
    "id" TEXT NOT NULL,
    "pieceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PrivatePhoto_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PrivatePhoto_userId_pieceId_key" ON "PrivatePhoto"("userId", "pieceId");
CREATE INDEX "PrivatePhoto_pieceId_idx" ON "PrivatePhoto"("pieceId");
ALTER TABLE "PrivatePhoto" ADD CONSTRAINT "PrivatePhoto_pieceId_fkey" FOREIGN KEY ("pieceId") REFERENCES "Piece"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PrivatePhoto" ADD CONSTRAINT "PrivatePhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PrivatePhoto" ENABLE ROW LEVEL SECURITY;
