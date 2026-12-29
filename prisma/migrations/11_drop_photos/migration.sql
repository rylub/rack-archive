-- Private photos can be of a drop too. Drops live in lib/data/drops.ts, so dropId isn't a foreign key.
ALTER TABLE "PrivatePhoto" ALTER COLUMN "pieceId" DROP NOT NULL;
ALTER TABLE "PrivatePhoto" ADD COLUMN "dropId" TEXT;
ALTER TABLE "PrivatePhoto" ADD CONSTRAINT "PrivatePhoto_one_subject" CHECK (num_nonnulls("pieceId", "dropId") = 1);
CREATE UNIQUE INDEX "PrivatePhoto_userId_dropId_key" ON "PrivatePhoto"("userId", "dropId");
