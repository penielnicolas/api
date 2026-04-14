/*
  Warnings:

  - You are about to drop the `_AdToAdsStore` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `store_id` to the `ads` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."_AdToAdsStore" DROP CONSTRAINT "_AdToAdsStore_A_fkey";

-- DropForeignKey
ALTER TABLE "public"."_AdToAdsStore" DROP CONSTRAINT "_AdToAdsStore_B_fkey";

-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "store_id" TEXT NOT NULL;

-- DropTable
DROP TABLE "public"."_AdToAdsStore";

-- AddForeignKey
ALTER TABLE "ads" ADD CONSTRAINT "ads_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "ads_stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
