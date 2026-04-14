-- DropIndex
DROP INDEX "public"."ad_clicks_user_id_ad_id_key";

-- DropIndex
DROP INDEX "public"."ad_views_user_id_ad_id_key";

-- CreateIndex
CREATE INDEX "ad_clicks_created_at_idx" ON "ad_clicks"("created_at");

-- CreateIndex
CREATE INDEX "ad_views_created_at_idx" ON "ad_views"("created_at");
