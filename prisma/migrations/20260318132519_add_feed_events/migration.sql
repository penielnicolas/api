/*
  Warnings:

  - The primary key for the `user_interests` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `categoryId` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `categoryName` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `confidence` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `evidenceCount` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `expiresAt` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `firstDetectedAt` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `id` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `interestType` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `lastDetectedAt` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `source` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `sourceEventId` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `subcategoryName` on the `user_interests` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `user_interests` table. All the data in the column will be lost.
  - Added the required column `category_slug` to the `user_interests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `user_interests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `user_interests` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('VIEW', 'CLICK', 'LIKE', 'LOVE', 'UNLIKE', 'COMMENT', 'REPOST', 'SHARE', 'SAVE', 'MESSAGE', 'PURCHASE', 'SEARCH_CLICK', 'PROFILE_VIEW', 'FOLLOW', 'UNFOLLOW');

-- DropForeignKey
ALTER TABLE "public"."user_interests" DROP CONSTRAINT "user_interests_userId_fkey";

-- DropIndex
DROP INDEX "public"."user_interests_categoryId_idx";

-- DropIndex
DROP INDEX "public"."user_interests_lastDetectedAt_idx";

-- DropIndex
DROP INDEX "public"."user_interests_score_idx";

-- DropIndex
DROP INDEX "public"."user_interests_userId_categoryId_interestType_key";

-- DropIndex
DROP INDEX "public"."user_interests_userId_idx";

-- DropIndex
DROP INDEX "public"."user_interests_userId_isActive_idx";

-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "feed_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "feed_scored_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "user_interests" DROP CONSTRAINT "user_interests_pkey",
DROP COLUMN "categoryId",
DROP COLUMN "categoryName",
DROP COLUMN "confidence",
DROP COLUMN "evidenceCount",
DROP COLUMN "expiresAt",
DROP COLUMN "firstDetectedAt",
DROP COLUMN "id",
DROP COLUMN "interestType",
DROP COLUMN "isActive",
DROP COLUMN "lastDetectedAt",
DROP COLUMN "source",
DROP COLUMN "sourceEventId",
DROP COLUMN "subcategoryName",
DROP COLUMN "userId",
ADD COLUMN     "category_slug" TEXT NOT NULL,
ADD COLUMN     "event_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "user_id" TEXT NOT NULL,
ADD CONSTRAINT "user_interests_pkey" PRIMARY KEY ("user_id", "category_slug");

-- CreateTable
CREATE TABLE "user_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "EventType" NOT NULL,
    "ad_id" TEXT,
    "seller_id" TEXT,
    "category_slug" TEXT,
    "duration" INTEGER,
    "source" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_events_user_id_idx" ON "user_events"("user_id");

-- CreateIndex
CREATE INDEX "user_events_user_id_type_idx" ON "user_events"("user_id", "type");

-- CreateIndex
CREATE INDEX "user_events_ad_id_idx" ON "user_events"("ad_id");

-- CreateIndex
CREATE INDEX "user_events_user_id_created_at_idx" ON "user_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "user_events_type_created_at_idx" ON "user_events"("type", "created_at");

-- CreateIndex
CREATE INDEX "user_events_user_id_category_slug_idx" ON "user_events"("user_id", "category_slug");

-- CreateIndex
CREATE INDEX "ads_feed_score_idx" ON "ads"("feed_score");

-- CreateIndex
CREATE INDEX "user_interests_user_id_score_idx" ON "user_interests"("user_id", "score");

-- AddForeignKey
ALTER TABLE "user_events" ADD CONSTRAINT "user_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_events" ADD CONSTRAINT "user_events_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
