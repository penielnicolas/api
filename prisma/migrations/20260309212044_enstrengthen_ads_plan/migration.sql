/*
  Warnings:

  - You are about to drop the column `durations` on the `plans` table. All the data in the column will be lost.
  - You are about to drop the column `features` on the `plans` table. All the data in the column will be lost.
  - You are about to drop the column `prices` on the `plans` table. All the data in the column will be lost.
  - The `paymentStatus` column on the `subscriptions` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `AdsPayment` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `features` to the `subscriptions` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');

-- AlterTable
ALTER TABLE "plans" DROP COLUMN "durations",
DROP COLUMN "features",
DROP COLUMN "prices";

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "features" JSONB NOT NULL,
DROP COLUMN "paymentStatus",
ADD COLUMN     "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING';

-- DropTable
DROP TABLE "public"."AdsPayment";

-- DropEnum
DROP TYPE "public"."AdsPaymentStatus";

-- CreateTable
CREATE TABLE "plan_durations" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "features" JSONB NOT NULL,

    CONSTRAINT "plan_durations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'XOF',
    "status" "PaymentStatus" NOT NULL,
    "provider" TEXT NOT NULL,
    "providerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "plan_durations_plan_id_duration_key" ON "plan_durations"("plan_id", "duration");

-- AddForeignKey
ALTER TABLE "plan_durations" ADD CONSTRAINT "plan_durations_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
