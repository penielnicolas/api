-- CreateEnum
CREATE TYPE "PackPurchaseStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED');

-- CreateTable
CREATE TABLE "AdsPack" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "price" INTEGER NOT NULL,
    "duration" INTEGER,
    "features" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdsPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_pack_purchases" (
    "id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "pack_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "purchase_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3),
    "status" "PackPurchaseStatus" NOT NULL DEFAULT 'ACTIVE',
    "paymentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_pack_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdsPack_slug_key" ON "AdsPack"("slug");

-- CreateIndex
CREATE INDEX "ad_pack_purchases_ad_id_idx" ON "ad_pack_purchases"("ad_id");

-- CreateIndex
CREATE INDEX "ad_pack_purchases_user_id_idx" ON "ad_pack_purchases"("user_id");

-- CreateIndex
CREATE INDEX "ad_pack_purchases_expires_at_idx" ON "ad_pack_purchases"("expires_at");

-- AddForeignKey
ALTER TABLE "ad_pack_purchases" ADD CONSTRAINT "ad_pack_purchases_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_pack_purchases" ADD CONSTRAINT "ad_pack_purchases_pack_id_fkey" FOREIGN KEY ("pack_id") REFERENCES "AdsPack"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_pack_purchases" ADD CONSTRAINT "ad_pack_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
