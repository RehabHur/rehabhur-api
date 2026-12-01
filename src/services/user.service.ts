import bcrypt from "bcryptjs";

import { toUserResponseDto, type UserResponseDto } from "../dtos/user-response.dto.js";
import { getPrismaClient } from "../lib/prisma.js";
import { syncProfile } from "../lib/profiles.js";
import { UserRepository } from "../repository/users.repository.js";
import type { CreateUserDto } from "../schemas/auth.schema.js";
import type { User } from "../models/user.model.js";
import { AppError } from "../utils/AppError.js";

export class UserService {
    constructor(private readonly repository: UserRepository) { }

    async findAll(): Promise<UserResponseDto[]> {
        const users = await this.repository.findAll();
        return users.map(toUserResponseDto);
    }

    async findById(id: number): Promise<UserResponseDto> {
        const user = await this.repository.findById(id);
        if (!user || !user.passwordHash) {
            throw new AppError(404, "USER_NOT_FOUND", "No se encontró el usuario");
        }
        return toUserResponseDto(user);
    }

    async create(data: CreateUserDto): Promise<UserResponseDto> {
        if (await this.repository.findByEmail(data.email)) {
            throw new AppError(
                409,
                "DUPLICATE_EMAIL",
                "Ya existe un usuario registrado con este correo electrónico"
            );
        }

        if (await this.repository.findByDni(data.dni)) {
            throw new AppError(
                409,
                "DUPLICATE_DNI",
                "Ya existe un usuario registrado con este DNI"
            );
        }

        const passwordHash = await bcrypt.hash(data.password, 10);

        const person = await getPrismaClient().$transaction(async (tx) => {
            const created = await tx.person.create({
                data: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                    dni: data.dni,
                    email: data.email,
                    role: data.role,
                    passwordHash,
                },
            });
            await syncProfile(tx, created);
            return created;
        });

        return toUserResponseDto({ ...person, passwordHash: person.passwordHash ?? "" });
    }

    async validateCredentials(email: string, password: string): Promise<User> {
        const user = await this.repository.findByEmail(email);

        if (!user || !user.passwordHash) {
            throw new AppError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) {
            throw new AppError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
        }

        return user;
    }
}
