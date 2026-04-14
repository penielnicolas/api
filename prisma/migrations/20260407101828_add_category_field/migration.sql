-- CreateEnum
CREATE TYPE "FieldType" AS ENUM ('TEXT', 'TEXTAREA', 'NUMBER', 'SELECT', 'CHECKBOX', 'DATE');

-- CreateTable
CREATE TABLE "ad_category_fields" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "type" "FieldType" NOT NULL,
    "options" JSONB,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "validation" JSONB,
    "dependsOn" JSONB,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_category_fields_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ad_category_fields" ADD CONSTRAINT "ad_category_fields_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "ad_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
