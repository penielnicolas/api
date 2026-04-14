-- CreateEnum
CREATE TYPE "EscrowStatus" AS ENUM ('PENDING', 'FUNDED', 'RELEASED', 'REFUNDED', 'DISPUTED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AdsPaymentProvider" AS ENUM ('ORANGE_MONEY', 'WAVE', 'MTN_MOMO', 'MOOV_MONEY');

-- CreateEnum
CREATE TYPE "AdsEscrowSplitPhase" AS ENUM ('FIRST', 'SECOND', 'FULL');

-- CreateTable
CREATE TABLE "escrow_transactions" (
    "id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "commissionRate" DOUBLE PRECISION NOT NULL,
    "commissionAmount" INTEGER NOT NULL,
    "sellerAmount" INTEGER NOT NULL,
    "paymentProvider" "AdsPaymentProvider" NOT NULL,
    "buyer_phone" TEXT NOT NULL,
    "seller_phone" TEXT,
    "provider_ref" TEXT,
    "provider_status" TEXT,
    "status" "EscrowStatus" NOT NULL DEFAULT 'PENDING',
    "split_payment" BOOLEAN NOT NULL DEFAULT false,
    "split_phase" "AdsEscrowSplitPhase" NOT NULL DEFAULT 'FULL',
    "second_phase_id" TEXT,
    "confirmation_deadline" TIMESTAMP(3) NOT NULL,
    "funded_at" TIMESTAMP(3),
    "released_at" TIMESTAMP(3),
    "refunded_at" TIMESTAMP(3),
    "disputed_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "dispute_reason" TEXT,
    "dispute_notes" TEXT,
    "dispute_resolved_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "escrow_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "escrow_transactions_ad_id_idx" ON "escrow_transactions"("ad_id");

-- CreateIndex
CREATE INDEX "escrow_transactions_buyer_id_idx" ON "escrow_transactions"("buyer_id");

-- CreateIndex
CREATE INDEX "escrow_transactions_seller_id_idx" ON "escrow_transactions"("seller_id");

-- CreateIndex
CREATE INDEX "escrow_transactions_status_idx" ON "escrow_transactions"("status");

-- CreateIndex
CREATE INDEX "escrow_transactions_confirmation_deadline_idx" ON "escrow_transactions"("confirmation_deadline");

-- AddForeignKey
ALTER TABLE "escrow_transactions" ADD CONSTRAINT "escrow_transactions_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_transactions" ADD CONSTRAINT "escrow_transactions_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_transactions" ADD CONSTRAINT "escrow_transactions_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
