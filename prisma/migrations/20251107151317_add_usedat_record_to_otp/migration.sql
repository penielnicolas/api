-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OtpType" ADD VALUE 'SMS_VERIFICATION';
ALTER TYPE "OtpType" ADD VALUE 'SECURITY_VERIFICATION';

-- AlterTable
ALTER TABLE "otps" ADD COLUMN     "usedAt" TIMESTAMP(3);
