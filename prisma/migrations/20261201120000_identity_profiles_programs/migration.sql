-- DropForeignKey
ALTER TABLE "_ExerciseToProgram" DROP CONSTRAINT "_ExerciseToProgram_A_fkey";

-- DropForeignKey
ALTER TABLE "_ExerciseToProgram" DROP CONSTRAINT "_ExerciseToProgram_B_fkey";

-- DropForeignKey
ALTER TABLE "programs" DROP CONSTRAINT "programs_patientId_fkey";

-- DropForeignKey
ALTER TABLE "programs" DROP CONSTRAINT "programs_studentId_fkey";

-- AlterTable
ALTER TABLE "patients" ADD COLUMN     "personId" INTEGER;

-- AlterTable
ALTER TABLE "persons" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "password_hash" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "nationality" SET DEFAULT 'Argentina';

-- AlterTable
ALTER TABLE "programs" DROP COLUMN "patientId",
ADD COLUMN     "createdById" INTEGER,
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "difficulty" TEXT NOT NULL DEFAULT 'Moderado',
ALTER COLUMN "studentId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "students" ADD COLUMN     "personId" INTEGER;

-- AlterTable
ALTER TABLE "teachers" ADD COLUMN     "personId" INTEGER;

-- DropTable
DROP TABLE "_ExerciseToProgram";

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "person_id" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "replaced_by_id" TEXT,
    "user_agent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_exercises" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "exercise_id" INTEGER NOT NULL,
    "series" INTEGER NOT NULL DEFAULT 3,
    "repetitions" INTEGER NOT NULL DEFAULT 10,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "program_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_assignments" (
    "program_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_assignments_pkey" PRIMARY KEY ("program_id","patient_id")
);

-- CreateIndex
CREATE INDEX "refresh_tokens_person_id_idx" ON "refresh_tokens"("person_id");

-- CreateIndex
CREATE UNIQUE INDEX "program_exercises_program_id_exercise_id_key" ON "program_exercises"("program_id", "exercise_id");

-- CreateIndex
CREATE UNIQUE INDEX "patients_personId_key" ON "patients"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "students_personId_key" ON "students"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "teachers_personId_key" ON "teachers"("personId");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers" ADD CONSTRAINT "teachers_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programs" ADD CONSTRAINT "programs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "persons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programs" ADD CONSTRAINT "programs_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_exercises" ADD CONSTRAINT "program_exercises_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_exercises" ADD CONSTRAINT "program_exercises_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_assignments" ADD CONSTRAINT "program_assignments_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_assignments" ADD CONSTRAINT "program_assignments_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
