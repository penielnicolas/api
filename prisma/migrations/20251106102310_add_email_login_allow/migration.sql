-- AlterTable
ALTER TABLE "Email" ADD COLUMN     "isLoginAllowed" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "updatedAt" TIMESTAMP(3);
