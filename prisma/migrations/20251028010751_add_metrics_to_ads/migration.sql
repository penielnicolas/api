-- CreateEnum
CREATE TYPE "MetricType" AS ENUM ('IMPRESSION', 'CARD_VIEW', 'DETAIL_VIEW', 'CLICK', 'IMAGE_CLICK', 'TITLE_CLICK', 'PRICE_CLICK', 'LOCATION_CLICK', 'AVATAR_CLICK', 'TIME_SPENT', 'IMAGE_VIEW', 'IMAGE_ZOOM', 'GALLERY_NAV', 'DESCRIPTION_READ', 'LIKE', 'UNLIKE', 'SHARE', 'REPORT', 'CONTACT_CLICK', 'PAGE_LOAD', 'IMAGE_LOAD');

-- CreateTable
CREATE TABLE "ad_metrics" (
    "id" TEXT NOT NULL,
    "adId" TEXT NOT NULL,
    "userId" TEXT,
    "metricType" "MetricType" NOT NULL,
    "subType" TEXT,
    "durationMs" INTEGER,
    "clickElement" TEXT,
    "clickPosition" JSONB,
    "imageIndex" INTEGER,
    "imageAction" TEXT,
    "sessionId" TEXT,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "country" TEXT,
    "deviceType" TEXT,
    "loadTime" INTEGER,
    "pageReferrer" TEXT,
    "metadata" JSONB,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ad_metrics_adId_idx" ON "ad_metrics"("adId");

-- CreateIndex
CREATE INDEX "ad_metrics_userId_idx" ON "ad_metrics"("userId");

-- CreateIndex
CREATE INDEX "ad_metrics_metricType_idx" ON "ad_metrics"("metricType");

-- CreateIndex
CREATE INDEX "ad_metrics_recordedAt_idx" ON "ad_metrics"("recordedAt");

-- CreateIndex
CREATE INDEX "ad_metrics_sessionId_idx" ON "ad_metrics"("sessionId");

-- CreateIndex
CREATE INDEX "ad_metrics_metricType_recordedAt_idx" ON "ad_metrics"("metricType", "recordedAt");

-- AddForeignKey
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_adId_fkey" FOREIGN KEY ("adId") REFERENCES "Ad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
