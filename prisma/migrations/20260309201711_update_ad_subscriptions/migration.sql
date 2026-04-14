/*
  Warnings:

  - You are about to drop the column `store_id` on the `AdsPayment` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELED');

-- DropIndex
DROP INDEX "public"."subscriptions_user_id_idx";

-- AlterTable
ALTER TABLE "AdsPayment" DROP COLUMN "store_id",
ADD COLUMN     "subscription_id" TEXT,
ALTER COLUMN "currency" SET DEFAULT 'XOF';

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "adsUsed" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "boostUsed" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateIndex
CREATE INDEX "subscriptions_user_id_status_idx" ON "subscriptions"("user_id", "status");

-- CreateIndex
CREATE INDEX "subscriptions_user_id_isActive_idx" ON "subscriptions"("user_id", "isActive");
