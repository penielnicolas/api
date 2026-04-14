/*
  Warnings:

  - You are about to drop the column `saves_count` on the `ads` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ads" DROP COLUMN "saves_count",
ADD COLUMN     "saved_count" INTEGER NOT NULL DEFAULT 0;
