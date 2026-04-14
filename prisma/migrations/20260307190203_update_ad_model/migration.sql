/*
  Warnings:

  - Added the required column `author_id` to the `ads` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "AdStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'ARCHIVED', 'DRAFT');

-- CreateEnum
CREATE TYPE "AdReportStatus" AS ENUM ('PENDING', 'RESOLVED', 'DISMISSED');

-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "author_id" TEXT NOT NULL,
ADD COLUMN     "expires_at" TIMESTAMP(3),
ADD COLUMN     "location" JSONB,
ADD COLUMN     "moderation_reason" TEXT,
ADD COLUMN     "published_at" TIMESTAMP(3),
ADD COLUMN     "reports_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "saves_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "searchText" TEXT,
ADD COLUMN     "status" "AdStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "subcategory" TEXT,
ADD COLUMN     "viewed_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ad_images" (
    "id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "public_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_saves" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ad_saves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_reports" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "status" "AdReportStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ad_images_ad_id_idx" ON "ad_images"("ad_id");

-- CreateIndex
CREATE UNIQUE INDEX "ad_images_ad_id_order_key" ON "ad_images"("ad_id", "order");

-- CreateIndex
CREATE INDEX "ad_saves_user_id_idx" ON "ad_saves"("user_id");

-- CreateIndex
CREATE INDEX "ad_saves_ad_id_idx" ON "ad_saves"("ad_id");

-- CreateIndex
CREATE UNIQUE INDEX "ad_saves_user_id_ad_id_key" ON "ad_saves"("user_id", "ad_id");

-- CreateIndex
CREATE INDEX "ad_reports_ad_id_idx" ON "ad_reports"("ad_id");

-- CreateIndex
CREATE INDEX "ad_reports_user_id_idx" ON "ad_reports"("user_id");

-- CreateIndex
CREATE INDEX "ads_author_id_idx" ON "ads"("author_id");

-- CreateIndex
CREATE INDEX "ads_status_idx" ON "ads"("status");

-- CreateIndex
CREATE INDEX "ads_expires_at_idx" ON "ads"("expires_at");

-- CreateIndex
CREATE INDEX "ads_published_at_idx" ON "ads"("published_at");

-- CreateIndex
CREATE INDEX "ads_searchText_idx" ON "ads"("searchText");

-- AddForeignKey
ALTER TABLE "ads" ADD CONSTRAINT "ads_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_images" ADD CONSTRAINT "ad_images_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_saves" ADD CONSTRAINT "ad_saves_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_reports" ADD CONSTRAINT "ad_reports_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
