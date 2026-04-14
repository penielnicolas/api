/*
  Warnings:

  - You are about to drop the column `user_id` on the `ads_stories` table. All the data in the column will be lost.
  - You are about to drop the column `view_count` on the `ads_stories` table. All the data in the column will be lost.
  - Added the required column `author_id` to the `ads_stories` table without a default value. This is not possible if the table is not empty.
  - Added the required column `media_type` to the `ads_stories` table without a default value. This is not possible if the table is not empty.
  - Added the required column `media_url` to the `ads_stories` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."ads_stories" DROP CONSTRAINT "ads_stories_ad_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."ads_stories" DROP CONSTRAINT "ads_stories_user_id_fkey";

-- DropIndex
DROP INDEX "public"."ads_stories_ad_id_user_id_key";

-- DropIndex
DROP INDEX "public"."ads_stories_user_id_idx";

-- AlterTable
ALTER TABLE "ads_stories" DROP COLUMN "user_id",
DROP COLUMN "view_count",
ADD COLUMN     "author_id" TEXT NOT NULL,
ADD COLUMN     "caption" TEXT,
ADD COLUMN     "has_poll" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "media_type" TEXT NOT NULL,
ADD COLUMN     "media_url" TEXT NOT NULL,
ALTER COLUMN "ad_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "ads_story_poll_options" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "story_id" TEXT NOT NULL,

    CONSTRAINT "ads_story_poll_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ads_story_poll_votes" (
    "id" TEXT NOT NULL,
    "voted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "option_id" TEXT NOT NULL,
    "voter_id" TEXT NOT NULL,

    CONSTRAINT "ads_story_poll_votes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ads_story_poll_options_story_id_idx" ON "ads_story_poll_options"("story_id");

-- CreateIndex
CREATE INDEX "ads_story_poll_votes_option_id_idx" ON "ads_story_poll_votes"("option_id");

-- CreateIndex
CREATE UNIQUE INDEX "ads_story_poll_votes_option_id_voter_id_key" ON "ads_story_poll_votes"("option_id", "voter_id");

-- CreateIndex
CREATE INDEX "ads_stories_author_id_idx" ON "ads_stories"("author_id");

-- AddForeignKey
ALTER TABLE "ads_stories" ADD CONSTRAINT "ads_stories_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_stories" ADD CONSTRAINT "ads_stories_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_story_poll_options" ADD CONSTRAINT "ads_story_poll_options_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "ads_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_story_poll_votes" ADD CONSTRAINT "ads_story_poll_votes_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "ads_story_poll_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_story_poll_votes" ADD CONSTRAINT "ads_story_poll_votes_voter_id_fkey" FOREIGN KEY ("voter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
