-- CreateTable
CREATE TABLE "ads_portfolios" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "logo" TEXT,
    "banner" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ads_portfolios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_categories" (
    "id" TEXT NOT NULL,
    "portfolio_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portfolio_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ads_portfolios_user_id_key" ON "ads_portfolios"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "ads_portfolios_slug_key" ON "ads_portfolios"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_categories_portfolio_id_category_id_key" ON "portfolio_categories"("portfolio_id", "category_id");

-- AddForeignKey
ALTER TABLE "ads_portfolios" ADD CONSTRAINT "ads_portfolios_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_categories" ADD CONSTRAINT "portfolio_categories_portfolio_id_fkey" FOREIGN KEY ("portfolio_id") REFERENCES "ads_portfolios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_categories" ADD CONSTRAINT "portfolio_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "ad_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
