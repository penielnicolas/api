-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "reposted_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ads_reposts" (
    "id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ads_reposts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ads_stories" (
    "id" TEXT NOT NULL,
    "ad_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ads_stories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ads_story_views" (
    "id" TEXT NOT NULL,
    "story_id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ads_story_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ads_reposts_user_id_idx" ON "ads_reposts"("user_id");

-- CreateIndex
CREATE INDEX "ads_reposts_ad_id_idx" ON "ads_reposts"("ad_id");

-- CreateIndex
CREATE INDEX "ads_reposts_created_at_idx" ON "ads_reposts"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "ads_reposts_ad_id_user_id_key" ON "ads_reposts"("ad_id", "user_id");

-- CreateIndex
CREATE INDEX "ads_stories_user_id_idx" ON "ads_stories"("user_id");

-- CreateIndex
CREATE INDEX "ads_stories_expires_at_idx" ON "ads_stories"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "ads_stories_ad_id_user_id_key" ON "ads_stories"("ad_id", "user_id");

-- CreateIndex
CREATE INDEX "ads_story_views_story_id_idx" ON "ads_story_views"("story_id");

-- CreateIndex
CREATE UNIQUE INDEX "ads_story_views_story_id_viewer_id_key" ON "ads_story_views"("story_id", "viewer_id");

-- AddForeignKey
ALTER TABLE "ads_reposts" ADD CONSTRAINT "ads_reposts_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_reposts" ADD CONSTRAINT "ads_reposts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_stories" ADD CONSTRAINT "ads_stories_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_stories" ADD CONSTRAINT "ads_stories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_story_views" ADD CONSTRAINT "ads_story_views_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "ads_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_story_views" ADD CONSTRAINT "ads_story_views_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
