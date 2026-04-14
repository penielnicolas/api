-- DropForeignKey
ALTER TABLE "public"."ads" DROP CONSTRAINT "ads_store_id_fkey";

-- AlterTable
ALTER TABLE "ads" ALTER COLUMN "store_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "ads" ADD CONSTRAINT "ads_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "ads_stores"("id") ON DELETE SET NULL ON UPDATE CASCADE;
