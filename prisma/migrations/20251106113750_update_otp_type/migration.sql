/*
  Warnings:

  - The values [VERIFICATION] on the enum `OtpType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "OtpType_new" AS ENUM ('EMAIL_VERIFICATION', 'PHONE_VERIFICATION', 'PASSWORD_RESET', 'TWO_FACTOR');
ALTER TABLE "otps" ALTER COLUMN "type" TYPE "OtpType_new" USING ("type"::text::"OtpType_new");
ALTER TYPE "OtpType" RENAME TO "OtpType_old";
ALTER TYPE "OtpType_new" RENAME TO "OtpType";
DROP TYPE "public"."OtpType_old";
COMMIT;
