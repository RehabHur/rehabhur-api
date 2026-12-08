/*
  Warnings:

  - You are about to drop the `program_clinical_messages` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "program_clinical_messages" DROP CONSTRAINT "program_clinical_messages_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "program_clinical_messages" DROP CONSTRAINT "program_clinical_messages_program_id_fkey";

-- DropForeignKey
ALTER TABLE "program_clinical_messages" DROP CONSTRAINT "program_clinical_messages_student_id_fkey";

-- AlterTable
ALTER TABLE "program_academic_feedbacks" ALTER COLUMN "message" DROP NOT NULL;

-- DropTable
DROP TABLE "program_clinical_messages";

-- DropEnum
DROP TYPE "MessageAuthorRole";

-- CreateTable
CREATE TABLE "program_clinical_comments" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "author_id" INTEGER NOT NULL,
    "author_role" "Role" NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_clinical_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "program_clinical_comments_program_id_created_at_idx" ON "program_clinical_comments"("program_id", "created_at");

-- CreateIndex
CREATE INDEX "program_clinical_comments_author_id_idx" ON "program_clinical_comments"("author_id");

-- AddForeignKey
ALTER TABLE "program_clinical_comments" ADD CONSTRAINT "program_clinical_comments_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_clinical_comments" ADD CONSTRAINT "program_clinical_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
