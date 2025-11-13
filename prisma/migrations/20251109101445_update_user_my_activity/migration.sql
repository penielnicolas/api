/*
  Warnings:

  - You are about to drop the `user_activities` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."user_activities" DROP CONSTRAINT "user_activities_userId_fkey";

-- DropTable
DROP TABLE "public"."user_activities";

-- DropEnum
DROP TYPE "public"."ActivityCategory";

-- CreateTable
CREATE TABLE "my_activities" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "pageTitle" TEXT NOT NULL,
    "pageUrl" TEXT NOT NULL,
    "pagePath" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "my_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "my_activities_userId_timestamp_idx" ON "my_activities"("userId", "timestamp");

-- AddForeignKey
ALTER TABLE "my_activities" ADD CONSTRAINT "my_activities_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
