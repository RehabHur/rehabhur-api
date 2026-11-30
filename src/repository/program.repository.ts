import { Program } from "../models/program.model.js";
import { getPrismaClient } from "../lib/prisma.js";
import {
  CreateProgramDto,
  UpdateProgramDto,
  UpdateProgramStatusDto,
} from "../schemas/program.schema.js";

export class ProgramRepository {
  async findAll(): Promise<Program[]> {
    return getPrismaClient().program.findMany({
      include: {
        patient: { select: { id: true, name: true, last_name: true } },
        student: { select: { id: true, name: true, last_name: true } },
        exercises: false,
      },
    });
  }

  async findById(id: number): Promise<Program | null> {
    return getPrismaClient().program.findUnique({
      where: { id },
      include: {
        patient: { select: { id: true, name: true, last_name: true } },
        student: { select: { id: true, name: true, last_name: true } },
        exercises: true,
      },
    });
  }

  async create(data: CreateProgramDto): Promise<Program> {
    const { studentId, patientId, exerciseIds, status, ...programData } = data;

    return getPrismaClient().program.create({
      data: {
        ...programData,
        ...(status && { status }),
        student: { connect: { id: studentId } },
        patient: { connect: { id: patientId } },
        exercises: {
          connect: exerciseIds.map((id) => ({ id })),
        },
      },
      include: {
        patient: { select: { id: true, name: true, last_name: true } },
        student: { select: { id: true, name: true, last_name: true } },
        exercises: true,
      },
    });
  }

  async delete(id: number): Promise<Program> {
    return getPrismaClient().program.delete({ where: { id } });
  }

  async update(id: number, data: UpdateProgramDto): Promise<Program> {
    const { exerciseIds, ...programData } = data;

    return getPrismaClient().program.update({
      where: { id },
      data: {
        ...programData,
        ...(exerciseIds && {
          exercises: {
            set: exerciseIds.map((id) => ({ id })),
          },
        }),
      },
      include: {
        patient: { select: { id: true, name: true, last_name: true } },
        student: { select: { id: true, name: true, last_name: true } },
        exercises: true,
      },
    });
  }

  async updateStatus(
    id: number,
    status: "APPROVED" | "REJECTED",
  ): Promise<Program> {
    return getPrismaClient().program.update({
      where: { id },
      data: { status },
      include: {
        patient: { select: { id: true, name: true, last_name: true } },
        student: { select: { id: true, name: true, last_name: true } },
        exercises: true,
      },
    });
  }

  async isTeacherInStudentCommission(
    teacherId: number,
    studentId: number,
  ): Promise<boolean> {
    const student = await getPrismaClient().student.findUnique({
      where: { id: studentId },
      include: {
        commission: {
          include: { teachers: true },
        },
      },
    });

    if (!student || !student.commission) return false;

    return student.commission.teachers.some((t) => t.id === teacherId);
  }
}
