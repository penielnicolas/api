/*
  Warnings:

  - Added the required column `stats` to the `plans` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "plans" ADD COLUMN     "stats" TEXT NOT NULL;
