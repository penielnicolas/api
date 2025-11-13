-- AlterTable
ALTER TABLE "my_activities" ADD COLUMN     "deviceInfo" JSONB,
ADD COLUMN     "ipAddress" TEXT,
ADD COLUMN     "location" JSONB,
ADD COLUMN     "userAgent" TEXT;
