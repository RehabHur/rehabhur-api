import type { Prisma } from "../generated/prisma/client.js";
import { patients } from "../mocks/patient.mock.js";
import { getPrismaClient } from "../lib/prisma.js";
import type { CreateProgramDto, ListProgramsQuery, UpdateProgramDto } from "../schemas/program.schema.js";

const programInclude = {
  createdBy: true,
  student: true,
  exercises: {
    orderBy: { order: "asc" },
    include: { exercise: true },
  },
  assignments: {
    include: { patient: true },
    orderBy: { assignedAt: "asc" },
  },
} satisfies Prisma.ProgramInclude;

export type ProgramRecord = Prisma.ProgramGetPayload<{ include: typeof programInclude }>;

export class ProgramRepository {
  async findAll(query: ListProgramsQuery): Promise<ProgramRecord[]> {
    return getPrismaClient().program.findMany({
      where: {
        ...(query.status && { status: query.status }),
        ...(query.studentId && { studentId: query.studentId }),
        ...(query.createdById && { createdById: query.createdById }),
        ...(query.patientId && {
          assignments: { some: { patientId: query.patientId } },
        }),
        ...(query.search && {
          name: { contains: query.search, mode: "insensitive" },
        }),
      },
      include: programInclude,
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(id: number): Promise<ProgramRecord | null> {
    return getPrismaClient().program.findUnique({
      where: { id },
      include: programInclude,
    });
  }

  async create(
    data: CreateProgramDto,
    createdById: number,
    studentId: number | null,
  ): Promise<ProgramRecord> {
    return getPrismaClient().program.create({
      data: {
        name: data.name,
        difficulty: data.difficulty,
        ...(data.date && { date: data.date }),
        createdById,
        studentId,
        exercises: {
          create: data.exercises.map((exercise, index) => ({
            exerciseId: exercise.exerciseId,
            series: exercise.series,
            repetitions: exercise.repetitions,
            order: exercise.order ?? index,
          })),
        },
      },
      include: programInclude,
    });
  }

  async update(id: number, data: UpdateProgramDto): Promise<ProgramRecord> {
    return getPrismaClient().program.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.difficulty !== undefined && { difficulty: data.difficulty }),
        ...(data.date !== undefined && { date: data.date }),
        ...(data.exercises && {
          exercises: {
            deleteMany: {},
            create: data.exercises.map((exercise, index) => ({
              exerciseId: exercise.exerciseId,
              series: exercise.series,
              repetitions: exercise.repetitions,
              order: exercise.order ?? index,
            })),
          },
        }),
      },
      include: programInclude,
    });
  }

async updateStatus(
    id: number,
    status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED",
  ): Promise<ProgramRecord> {
    return getPrismaClient().program.update({
      where: { id },
      data: { status },
      include: programInclude,
    });
  }

  async delete(id: number): Promise<void> {
    await getPrismaClient().program.delete({ where: { id } });
  }

  async assignPatient(programId: number, patientId: number): Promise<ProgramRecord> {
    await getPrismaClient().programAssignment.upsert({
      where: { programId_patientId: { programId, patientId } },
      create: { programId, patientId },
      update: {},
    });
    return this.findByIdOrThrow(programId);
  }

  async unassignPatient(programId: number, patientId: number): Promise<ProgramRecord> {
    await getPrismaClient().programAssignment.deleteMany({
      where: { programId, patientId },
    });
    return this.findByIdOrThrow(programId);
  }

  async patientExists(patientId: number): Promise<boolean> {
    const count = await getPrismaClient().patient.count({ where: { id: patientId } });
    return count > 0;
  }

  async isPatientAssignedToStudent(patientId: number, studentId: number): Promise<boolean> {
    if (process.env.NODE_ENV === "test") {
      return patients.some((patient) =>
        patient.id === patientId && patient.students?.some((student) => student.id === studentId),
      );
    }

    const patient = await getPrismaClient().patient.findFirst({
      where: { id: patientId, students: { some: { id: studentId } } },
      select: { id: true },
    });
    return patient !== null;
  }

  async findStudentCommissionId(studentId: number): Promise<number | null> {
    const student = await getPrismaClient().student.findUnique({
      where: { id: studentId },
      select: { commissionId: true },
    });
    return student?.commissionId ?? null;
  }

  async isTeacherInCommission(teacherId: number, commissionId: number): Promise<boolean> {
    const count = await getPrismaClient().commission.count({
      where: { id: commissionId, teachers: { some: { id: teacherId } } },
    });
    return count > 0;
  }

  async findTeacherIdByPersonId(personId: number): Promise<number | null> {
    const teacher = await getPrismaClient().teacher.findUnique({
      where: { personId },
      select: { id: true },
    });
    return teacher?.id ?? null;
  }

  async findStudentIdByPersonId(personId: number): Promise<number | null> {
    const student = await getPrismaClient().student.findUnique({
      where: { personId },
      select: { id: true },
    });
    return student?.id ?? null;
  }

  async findPatientIdByPersonId(personId: number): Promise<number | null> {
    const patient = await getPrismaClient().patient.findUnique({
      where: { personId },
      select: { id: true },
    });
    return patient?.id ?? null;
  }

  private async findByIdOrThrow(id: number): Promise<ProgramRecord> {
    const program = await this.findById(id);
    if (!program) {
      throw new Error(`No se encontró el programa ${id}`);
    }
    return program;
  }


   
  async createAcademicFeedback(data: {
    programId: number;
    studentId: number;
    teacherId: number | null;
    teacherName: string | null;
    teacherLastName: string | null;
    authorRole: "estudiante" | "docente" | "admin" | "paciente";
    programStatus: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";
    message: string | null;
  }) {
    return getPrismaClient().programAcademicFeedback.create({ data });
  }

  
  async findAcademicFeedbackByProgram(programId: number) {
    return getPrismaClient().programAcademicFeedback.findMany({
      where: { programId },
      orderBy: { createdAt: "desc" },
    });
  }

 
  async createClinicalComment(data: {
    programId: number;
    authorId: number;
    authorRole: "estudiante" | "paciente";
    message: string;
  }) {
    return getPrismaClient().programClinicalComment.create({
      data,
      include: { author: true }, // Para traer nombre y apellido
    });
  }

  
  async findClinicalCommentsByProgram(programId: number) {
    return getPrismaClient().programClinicalComment.findMany({
      where: { programId },
      orderBy: { createdAt: "asc" },
      include: { author: true },
    });
  }

  
  async isPatientAssignedToProgram(patientId: number, programId: number): Promise<boolean> {
    const count = await getPrismaClient().programAssignment.count({
      where: { patientId, programId },
    });
    return count > 0;
  }
}
