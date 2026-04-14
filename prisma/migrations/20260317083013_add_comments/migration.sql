-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "comments_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ad_comments" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "like_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ad_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ad_comments_ad_id_idx" ON "ad_comments"("ad_id");

-- CreateIndex
CREATE INDEX "ad_comments_author_id_idx" ON "ad_comments"("author_id");

-- CreateIndex
CREATE INDEX "ad_comments_parent_id_idx" ON "ad_comments"("parent_id");

-- AddForeignKey
ALTER TABLE "ad_comments" ADD CONSTRAINT "ad_comments_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_comments" ADD CONSTRAINT "ad_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_comments" ADD CONSTRAINT "ad_comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "ad_comments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
