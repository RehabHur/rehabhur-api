import type { Person } from "../models/person.model.js";
import { getPrismaClient } from "../lib/prisma.js";
import type { CreatePersonDto, UpdatePersonDto } from "../schemas/person.schema.js";

export class PersonRepository {
  async findAll(): Promise<Person[]> {
    return getPrismaClient().person.findMany({ orderBy: { id: "asc" } });
  }

  async findById(id: number): Promise<Person | null> {
    return getPrismaClient().person.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<Person | null> {
    return getPrismaClient().person.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findByDni(dni: string): Promise<Person | null> {
    return getPrismaClient().person.findUnique({ where: { dni: dni.trim() } });
  }

  async create(data: CreatePersonDto, passwordHash: string | null): Promise<Person> {
    return getPrismaClient().person.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        dni: data.dni,
        email: data.email,
        nationality: data.nationality,
        role: data.role,
        passwordHash,
      },
    });
  }

  async update(
    id: number,
    data: Omit<UpdatePersonDto, "password">,
    passwordHash?: string,
  ): Promise<Person> {
    return getPrismaClient().person.update({
      where: { id },
      data: {
        ...data,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });
  }

  async delete(id: number): Promise<Person> {
    return getPrismaClient().person.delete({ where: { id } });
  }
}
