-- CreateTable
CREATE TABLE "ads_story_reactions" (
    "id" TEXT NOT NULL,
    "story_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ads_story_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ads_story_reactions_story_id_idx" ON "ads_story_reactions"("story_id");

-- CreateIndex
CREATE UNIQUE INDEX "ads_story_reactions_story_id_user_id_key" ON "ads_story_reactions"("story_id", "user_id");

-- AddForeignKey
ALTER TABLE "ads_story_reactions" ADD CONSTRAINT "ads_story_reactions_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "ads_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_story_reactions" ADD CONSTRAINT "ads_story_reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
