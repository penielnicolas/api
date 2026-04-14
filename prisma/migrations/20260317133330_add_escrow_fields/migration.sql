-- CreateEnum
CREATE TYPE "EscrowMode" AS ENUM ('MANDATORY', 'RECOMMENDED', 'OPTIONAL', 'NONE');

-- AlterTable
ALTER TABLE "ad_categories" ADD COLUMN     "escrowHighAmount" INTEGER,
ADD COLUMN     "escrowMinAmount" INTEGER,
ADD COLUMN     "escrowMode" "EscrowMode" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "escrowRate" DOUBLE PRECISION,
ADD COLUMN     "escrowReleaseDelay" TEXT,
ADD COLUMN     "escrowSplitPayment" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "ad_categories_escrowMode_idx" ON "ad_categories"("escrowMode");
