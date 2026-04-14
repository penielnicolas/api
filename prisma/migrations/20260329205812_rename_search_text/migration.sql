/*
  Warnings:

  - You are about to drop the column `searchText` on the `ads` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."ads_searchText_idx";

-- AlterTable
ALTER TABLE "ads" DROP COLUMN "searchText",
ADD COLUMN     "search_text" TEXT;

-- CreateIndex
CREATE INDEX "ads_search_text_idx" ON "ads"("search_text");
