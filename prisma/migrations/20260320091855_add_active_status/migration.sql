-- AlterEnum
ALTER TYPE "AdStatus" ADD VALUE 'ACTIVE';

-- CreateTable
CREATE TABLE "popular_searches" (
    "query" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "category" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "popular_searches_pkey" PRIMARY KEY ("query")
);

-- CreateTable
CREATE TABLE "ads_search_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "query" TEXT NOT NULL,
    "category" TEXT,
    "city" TEXT,
    "results" INTEGER NOT NULL DEFAULT 0,
    "clicked_ad_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ads_search_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "popular_searches_count_idx" ON "popular_searches"("count" DESC);

-- CreateIndex
CREATE INDEX "ads_search_history_user_id_idx" ON "ads_search_history"("user_id");

-- CreateIndex
CREATE INDEX "ads_search_history_query_idx" ON "ads_search_history"("query");

-- CreateIndex
CREATE INDEX "ads_search_history_created_at_idx" ON "ads_search_history"("created_at");

-- AddForeignKey
ALTER TABLE "ads_search_history" ADD CONSTRAINT "ads_search_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ads_search_history" ADD CONSTRAINT "ads_search_history_clicked_ad_id_fkey" FOREIGN KEY ("clicked_ad_id") REFERENCES "ads"("id") ON DELETE SET NULL ON UPDATE CASCADE;
