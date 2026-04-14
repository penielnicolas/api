/*
  Warnings:

  - You are about to drop the column `moderation_reason` on the `ads` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "AdModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "ads" DROP COLUMN "moderation_reason",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ad_moderations" (
    "id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "status" "AdModerationStatus" NOT NULL,
    "team_id" TEXT,
    "priority" TEXT,
    "risk_score" DOUBLE PRECISION,
    "flags" JSONB,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_moderations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ad_moderations_ad_id_key" ON "ad_moderations"("ad_id");

-- AddForeignKey
ALTER TABLE "ad_moderations" ADD CONSTRAINT "ad_moderations_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
