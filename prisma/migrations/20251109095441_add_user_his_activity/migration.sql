-- CreateEnum
CREATE TYPE "ActivityCategory" AS ENUM ('GENERAL', 'SECURITY', 'PROFILE', 'ADS', 'MESSAGING', 'PAYMENT', 'SEARCH', 'SETTINGS');

-- CreateTable
CREATE TABLE "user_activities" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "pageTitle" TEXT NOT NULL,
    "pageUrl" TEXT NOT NULL,
    "pagePath" TEXT NOT NULL,
    "referrer" TEXT,
    "pageLoadTime" INTEGER,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "location" JSONB,
    "device" JSONB,
    "screenSize" JSONB,
    "timeSpent" INTEGER,
    "scrollDepth" INTEGER,
    "interactions" JSONB,
    "category" "ActivityCategory" NOT NULL DEFAULT 'GENERAL',
    "subcategory" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_activities_userId_timestamp_idx" ON "user_activities"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "user_activities_domain_timestamp_idx" ON "user_activities"("domain", "timestamp");

-- CreateIndex
CREATE INDEX "user_activities_category_timestamp_idx" ON "user_activities"("category", "timestamp");

-- AddForeignKey
ALTER TABLE "user_activities" ADD CONSTRAINT "user_activities_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
