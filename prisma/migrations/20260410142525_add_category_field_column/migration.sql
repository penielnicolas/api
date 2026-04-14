-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "FieldType" ADD VALUE 'images';
ALTER TYPE "FieldType" ADD VALUE 'phone';

-- AlterTable
ALTER TABLE "ad_categories" ADD COLUMN     "form_config" JSONB;

-- AlterTable
ALTER TABLE "ad_category_fields" ADD COLUMN     "group_id" TEXT;
