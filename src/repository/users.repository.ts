import { getPrismaClient } from "../lib/prisma.js";
import type { CreateUserData, User } from "../models/user.model.js";
import type { Role } from "../models/role.model.js";

const toUser = (person: {
    id: number;
    firstName: string;
    lastName: string;
    dni: string;
    email: string;
    role: Role;
    passwordHash: string | null;
}): User => ({
    id: person.id,
    firstName: person.firstName,
    lastName: person.lastName,
    dni: person.dni,
    email: person.email,
    passwordHash: person.passwordHash ?? "",
    role: person.role,
});

export class UserRepository {
    async findAll(): Promise<User[]> {
        const persons = await getPrismaClient().person.findMany({
            orderBy: { id: "asc" },
        });
        return persons.map(toUser);
    }

    async findById(id: number): Promise<User | undefined> {
        const person = await getPrismaClient().person.findUnique({ where: { id } });
        return person ? toUser(person) : undefined;
    }

    async findByEmail(email: string): Promise<User | undefined> {
        const normalized = email.trim().toLowerCase();
        const person = await getPrismaClient().person.findUnique({
            where: { email: normalized },
        });
        return person ? toUser(person) : undefined;
    }

    async findByDni(dni: string): Promise<User | undefined> {
        const person = await getPrismaClient().person.findUnique({
            where: { dni: dni.trim() },
        });
        return person ? toUser(person) : undefined;
    }

    async create(data: CreateUserData): Promise<User> {
        const person = await getPrismaClient().person.create({
            data: {
                firstName: data.firstName,
                lastName: data.lastName,
                dni: data.dni,
                email: data.email.trim().toLowerCase(),
                nationality: data.nationality ?? "Argentina",
                role: data.role,
                passwordHash: data.passwordHash,
            },
        });
        return toUser(person);
    }

    async updatePassword(id: number, passwordHash: string): Promise<void> {
        await getPrismaClient().person.update({
            where: { id },
            data: { passwordHash },
        });
    }
}
