-- CreateEnum
CREATE TYPE "ReactionType" AS ENUM ('LIKE', 'LOVE');

-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "like_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "love_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "total_reactions" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ad_reactions" (
    "id" TEXT NOT NULL,
    "post_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "ReactionType" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ad_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ad_reactions_post_id_user_id_key" ON "ad_reactions"("post_id", "user_id");

-- AddForeignKey
ALTER TABLE "ad_reactions" ADD CONSTRAINT "ad_reactions_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_reactions" ADD CONSTRAINT "ad_reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
