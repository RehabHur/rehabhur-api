-- CreateEnum
CREATE TYPE "MessageAuthorRole" AS ENUM ('estudiante', 'docente', 'paciente');

-- CreateTable
CREATE TABLE "program_academic_feedbacks" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "teacher_id" INTEGER,
    "teacher_name" TEXT,
    "teacher_last_name" TEXT,
    "author_role" "Role" NOT NULL,
    "program_status" "ProgramStatus",
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_academic_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_clinical_messages" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "sender_role" "Role" NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_clinical_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "program_academic_feedbacks_program_id_created_at_idx" ON "program_academic_feedbacks"("program_id", "created_at");

-- CreateIndex
CREATE INDEX "program_academic_feedbacks_student_id_idx" ON "program_academic_feedbacks"("student_id");

-- CreateIndex
CREATE INDEX "program_academic_feedbacks_teacher_id_idx" ON "program_academic_feedbacks"("teacher_id");

-- CreateIndex
CREATE INDEX "program_clinical_messages_program_id_patient_id_created_at_idx" ON "program_clinical_messages"("program_id", "patient_id", "created_at");

-- CreateIndex
CREATE INDEX "program_clinical_messages_student_id_idx" ON "program_clinical_messages"("student_id");

-- CreateIndex
CREATE INDEX "program_clinical_messages_patient_id_idx" ON "program_clinical_messages"("patient_id");

-- AddForeignKey
ALTER TABLE "program_academic_feedbacks" ADD CONSTRAINT "program_academic_feedbacks_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_academic_feedbacks" ADD CONSTRAINT "program_academic_feedbacks_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_academic_feedbacks" ADD CONSTRAINT "program_academic_feedbacks_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_clinical_messages" ADD CONSTRAINT "program_clinical_messages_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_clinical_messages" ADD CONSTRAINT "program_clinical_messages_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_clinical_messages" ADD CONSTRAINT "program_clinical_messages_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
