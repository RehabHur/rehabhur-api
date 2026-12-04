import { Teacher } from "../models/teacher.model.js";
import { teachers } from "../mocks/teacher.mock.js";
import { commissions } from "../mocks/comission.mock.js";
import { getPrismaClient } from "../lib/prisma.js";
import {
  CreateTeacherDto,
  UpdateTeacherDto,
} from "../schemas/teacher.schema.js";

export class TeacherRepository {
  async findAll(): Promise<Teacher[]> {
    if (process.env.NODE_ENV === "test") {
      return teachers.map((teacher) => ({ ...teacher }));
    }

    return getPrismaClient().teacher.findMany();
  }

  async findByEmail(email: string): Promise<Teacher | null> {
    if (process.env.NODE_ENV === "test") {
      const teacher = teachers.find((item) => item.email === email);
      return teacher ? { ...teacher } : null;
    }

    return getPrismaClient().teacher.findUnique({
      where: { email },
    });
  }

  async findByDni(dni: string): Promise<Teacher | null> {
    if (process.env.NODE_ENV === "test") {
      const teacher = teachers.find((item) => item.dni === dni);
      return teacher ? { ...teacher } : null;
    }

    return getPrismaClient().teacher.findUnique({
      where: { dni },
    });
  }

  async findById(id: number): Promise<Teacher | null> {
    if (process.env.NODE_ENV === "test") {
      const teacher = teachers.find((item) => item.id === id);
      return teacher ? { ...teacher } : null;
    }

    return getPrismaClient().teacher.findUnique({
      where: { id },
      include: { commissions: true },
    });
  }

  async create(data: CreateTeacherDto): Promise<Teacher> {
    if (process.env.NODE_ENV === "test") {
      const id = teachers.length
        ? Math.max(...teachers.map((teacher) => teacher.id)) + 1
        : 1;
      const teacher = { id, ...data };
      teachers.push(teacher);
      return { ...teacher };
    }

    const { commissionIds, ...teacherData } = data;

    return getPrismaClient().teacher.create({
      data: {
        ...teacherData,

        commissions:
          commissionIds && commissionIds.length > 0
            ? {
              connect: commissionIds.map((id) => ({ id })),
            }
            : undefined,
      },
      include: { commissions: true },
    });
  }

  async update(id: number, data: UpdateTeacherDto): Promise<Teacher> {
    if (process.env.NODE_ENV === "test") {
      const index = teachers.findIndex((teacher) => teacher.id === id);
      if (index === -1) {
        throw new Error("No se encontró el docente de prueba");
      }

      teachers[index] = { ...teachers[index]!, ...data };
      return { ...teachers[index]! };
    }

    const { commissionIds, ...teacherData } = data;

    return getPrismaClient().teacher.update({
      where: { id },
      data: {
        ...teacherData,
        commissions: commissionIds
          ? {
            set: commissionIds.map((id) => ({ id })),
          }
          : undefined,
      },
      include: { commissions: true },
    });
  }

  async delete(id: number): Promise<Teacher> {
    if (process.env.NODE_ENV === "test") {
      const index = teachers.findIndex((teacher) => teacher.id === id);
      if (index === -1) {
        throw new Error("No se encontró el docente de prueba");
      }

      const [deleted] = teachers.splice(index, 1);
      return { ...deleted! };
    }

    return getPrismaClient().teacher.delete({ where: { id } });
  }

  async addCommissions(id: number, commissionIds: number[]): Promise<Teacher> {
    if (process.env.NODE_ENV === "test") {
      const index = teachers.findIndex((teacher) => teacher.id === id);
      if (index === -1) {
        throw new Error("No se encontró el docente de prueba");
      }

      const current = teachers[index]!;
      const existingCommissions = current.commissions ?? [];
      const existingIds = new Set(existingCommissions.map((c) => c.id));

      const newCommissions = commissions
        .filter((c) => commissionIds.includes(c.id) && !existingIds.has(c.id))
        .map((c) => ({ ...c }));

      const updatedCommissions = [...existingCommissions, ...newCommissions];
      teachers[index] = {
        ...current,
        commissions: updatedCommissions,
      };

      return {
        ...teachers[index]!,
        commissions: [...updatedCommissions],
      };
    }

    return getPrismaClient().teacher.update({
      where: { id },
      data: {
        commissions: {
          connect: commissionIds.map((commissionId) => ({ id: commissionId })),
        },
      },
      include: { commissions: true },
    });
  }



  async removeCommissions(id: number, commissionIds: number[]): Promise<Teacher> {
    if (process.env.NODE_ENV === "test") {
      const index = teachers.findIndex((teacher) => teacher.id === id);
      if (index === -1) {
        throw new Error("No se encontró el docente de prueba");
      }

      const current = teachers[index]!;
      const updatedCommissions = (current.commissions ?? []).filter(
        (c) => !commissionIds.includes(c.id),
      );

      teachers[index] = {
        ...current,
        commissions: updatedCommissions,
      };

      return {
        ...teachers[index]!,
        commissions: [...updatedCommissions],
      };
    }

    return getPrismaClient().teacher.update({
      where: { id },
      data: {
        commissions: {
          disconnect: commissionIds.map((commissionId) => ({ id: commissionId })),
        },
      },
      include: { commissions: true },
    });
  }


  async findByPersonId(personId: number): Promise<Teacher | null> {
    if (process.env.NODE_ENV === "test") {
      const teacher = teachers.find((item) => item.personId === personId);
      return teacher ? { ...teacher } : null;
    }

    return getPrismaClient().teacher.findUnique({
      where: { personId },
      include: { commissions: true },
    });
  }
}
