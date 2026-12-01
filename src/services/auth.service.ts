import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import {
    ACCESS_TOKEN_TTL,
    JWT_SECRET,
    REFRESH_TOKEN_TTL,
    REFRESH_TOKEN_TTL_MS,
} from "../config/jwt.js";
import { toUserResponseDto, type UserResponseDto } from "../dtos/user-response.dto.js";
import type {
    AuthResult,
    RefreshTokenPayload,
    TokenPair,
} from "../models/auth.model.js";
import type { User } from "../models/user.model.js";
import { RefreshTokenRepository } from "../repository/refreshToken.repository.js";
import type { SigninDto, SignupDto } from "../schemas/auth.schema.js";
import { AppError } from "../utils/AppError.js";
import { UserService } from "./user.service.js";

const invalidRefresh = () =>
    new AppError(
        401,
        "INVALID_REFRESH_TOKEN",
        "El refresh token no es válido o expiró"
    );

export class AuthService {
    constructor(
        private readonly users: UserService,
        private readonly refreshTokens: RefreshTokenRepository,
    ) { }

    async signup(data: SignupDto): Promise<AuthResult> {
        // El registro público siempre crea pacientes.
        const user = await this.users.create({ ...data, role: "paciente" });
        return this.issueSession(user);
    }

    async signin(data: SigninDto): Promise<AuthResult> {
        const user = await this.users.validateCredentials(data.email, data.password);
        return this.issueSession(toUserResponseDto(user));
    }

    async refresh(refreshToken: string): Promise<TokenPair> {
        const payload = this.verifyRefreshToken(refreshToken);
        const stored = await this.refreshTokens.findById(payload.jti);

        if (
            !stored ||
            stored.personId !== Number(payload.sub) ||
            stored.revokedAt !== null ||
            stored.expiresAt.getTime() <= Date.now()
        ) {
            throw invalidRefresh();
        }

        let user: UserResponseDto;
        try {
            user = await this.users.findById(Number(payload.sub));
        } catch {
            throw invalidRefresh();
        }

        // Rotación: el token usado se revoca y apunta al nuevo jti.
        const next = this.signRefreshToken(user);
        const rotated = await this.refreshTokens.rotate(payload.jti, next.jti);
        if (!rotated) {
            // Reutilización de un token ya rotado: revocamos toda la sesión.
            await this.refreshTokens.revokeAllForPerson(user.id);
            throw invalidRefresh();
        }

        await this.refreshTokens.create({
            id: next.jti,
            personId: user.id,
            expiresAt: next.expiresAt,
        });

        return {
            accessToken: this.signAccessToken(user),
            refreshToken: next.token,
        };
    }

    async logout(refreshToken: string): Promise<void> {
        try {
            const payload = this.verifyRefreshToken(refreshToken);
            await this.refreshTokens.revoke(payload.jti);
        } catch {
            // Un token inválido o expirado ya no permite iniciar sesión.
        }
    }

    async getProfile(userId: number): Promise<UserResponseDto> {
        return this.users.findById(userId);
    }

    private async issueSession(user: UserResponseDto): Promise<AuthResult> {
        const refresh = this.signRefreshToken(user);
        await this.refreshTokens.create({
            id: refresh.jti,
            personId: user.id,
            expiresAt: refresh.expiresAt,
        });

        return {
            user,
            accessToken: this.signAccessToken(user),
            refreshToken: refresh.token,
        };
    }

    private signAccessToken(user: UserResponseDto): string {
        return jwt.sign(
            { type: "access", role: user.role },
            JWT_SECRET,
            { subject: String(user.id), expiresIn: ACCESS_TOKEN_TTL }
        );
    }

    private signRefreshToken(user: UserResponseDto): {
        token: string;
        jti: string;
        expiresAt: Date;
    } {
        const jti = randomUUID();
        const token = jwt.sign(
            { type: "refresh" },
            JWT_SECRET,
            {
                subject: String(user.id),
                jwtid: jti,
                expiresIn: REFRESH_TOKEN_TTL,
            }
        );

        return { token, jti, expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS) };
    }

    private verifyRefreshToken(token: string): RefreshTokenPayload {
        let payload: RefreshTokenPayload;

        try {
            payload = jwt.verify(token, JWT_SECRET) as RefreshTokenPayload;
        } catch {
            throw invalidRefresh();
        }

        if (payload.type !== "refresh" || !payload.sub || !payload.jti) {
            throw invalidRefresh();
        }

        return payload;
    }
}
