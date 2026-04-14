-- AlterTable
ALTER TABLE "ads_stories" ADD COLUMN     "bg_color" TEXT,
ADD COLUMN     "text_content" TEXT,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'image',
ALTER COLUMN "media_type" DROP NOT NULL,
ALTER COLUMN "media_url" DROP NOT NULL;
