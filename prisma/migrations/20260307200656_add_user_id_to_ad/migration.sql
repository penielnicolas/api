/*
  Warnings:

  - You are about to drop the column `author_id` on the `ads` table. All the data in the column will be lost.
  - Added the required column `user_id` to the `ads` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."ads" DROP CONSTRAINT "ads_author_id_fkey";

-- DropIndex
DROP INDEX "public"."ads_author_id_idx";

-- AlterTable
ALTER TABLE "ads" DROP COLUMN "author_id",
ADD COLUMN     "user_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "ads_user_id_idx" ON "ads"("user_id");

-- AddForeignKey
ALTER TABLE "ads" ADD CONSTRAINT "ads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
