-- AlterEnum
ALTER TYPE "ProgramStatus" ADD VALUE 'DRAFT';

-- AlterTable
ALTER TABLE "programs" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
