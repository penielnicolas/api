-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "clicked_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "shared_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ad_views" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ad_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_clicks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ad_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_shares" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ad_shares_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ad_views_user_id_idx" ON "ad_views"("user_id");

-- CreateIndex
CREATE INDEX "ad_views_ad_id_idx" ON "ad_views"("ad_id");

-- CreateIndex
CREATE UNIQUE INDEX "ad_views_user_id_ad_id_key" ON "ad_views"("user_id", "ad_id");

-- CreateIndex
CREATE INDEX "ad_clicks_user_id_idx" ON "ad_clicks"("user_id");

-- CreateIndex
CREATE INDEX "ad_clicks_ad_id_idx" ON "ad_clicks"("ad_id");

-- CreateIndex
CREATE UNIQUE INDEX "ad_clicks_user_id_ad_id_key" ON "ad_clicks"("user_id", "ad_id");

-- CreateIndex
CREATE INDEX "ad_shares_user_id_idx" ON "ad_shares"("user_id");

-- CreateIndex
CREATE INDEX "ad_shares_ad_id_idx" ON "ad_shares"("ad_id");

-- CreateIndex
CREATE UNIQUE INDEX "ad_shares_user_id_ad_id_key" ON "ad_shares"("user_id", "ad_id");

-- AddForeignKey
ALTER TABLE "ad_views" ADD CONSTRAINT "ad_views_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_clicks" ADD CONSTRAINT "ad_clicks_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_shares" ADD CONSTRAINT "ad_shares_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
