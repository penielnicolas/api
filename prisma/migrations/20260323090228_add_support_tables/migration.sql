-- CreateEnum
CREATE TYPE "ArticleStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "FeedbackType" AS ENUM ('HELPFUL', 'NOT_HELPFUL');

-- CreateTable
CREATE TABLE "support_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "parent_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_articles" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT,
    "content" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "helpful_count" INTEGER NOT NULL DEFAULT 0,
    "not_helpful_count" INTEGER NOT NULL DEFAULT 0,
    "tags" TEXT[],
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_feedback" (
    "id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "FeedbackType" NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "support_categories_slug_key" ON "support_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "support_articles_slug_key" ON "support_articles"("slug");

-- CreateIndex
CREATE INDEX "support_articles_category_id_idx" ON "support_articles"("category_id");

-- CreateIndex
CREATE INDEX "support_articles_status_idx" ON "support_articles"("status");

-- CreateIndex
CREATE INDEX "support_articles_published_at_idx" ON "support_articles"("published_at");

-- CreateIndex
CREATE INDEX "support_articles_slug_idx" ON "support_articles"("slug");

-- CreateIndex
CREATE INDEX "support_feedback_article_id_idx" ON "support_feedback"("article_id");

-- CreateIndex
CREATE INDEX "support_feedback_user_id_idx" ON "support_feedback"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "support_feedback_article_id_user_id_key" ON "support_feedback"("article_id", "user_id");

-- AddForeignKey
ALTER TABLE "support_categories" ADD CONSTRAINT "support_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "support_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_articles" ADD CONSTRAINT "support_articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "support_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_articles" ADD CONSTRAINT "support_articles_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_feedback" ADD CONSTRAINT "support_feedback_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "support_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_feedback" ADD CONSTRAINT "support_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
