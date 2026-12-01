import { getPrismaClient } from "../lib/prisma.js";

export interface StoredRefreshTokenRecord {
    id: string;
    personId: number;
    expiresAt: Date;
    revokedAt: Date | null;
}

export class RefreshTokenRepository {
    async create(data: {
        id: string;
        personId: number;
        expiresAt: Date;
        userAgent?: string | null;
    }): Promise<void> {
        await getPrismaClient().refreshToken.create({ data });
    }

    async findById(id: string): Promise<StoredRefreshTokenRecord | null> {
        const token = await getPrismaClient().refreshToken.findUnique({
            where: { id },
        });
        return token;
    }

    /**
     * Revoca el token usado y registra cuál lo reemplazó (rotación).
     * Devuelve false si ya estaba revocado (posible reutilización).
     */
    async rotate(id: string, replacedById: string): Promise<boolean> {
        const result = await getPrismaClient().refreshToken.updateMany({
            where: { id, revokedAt: null },
            data: { revokedAt: new Date(), replacedById },
        });
        return result.count > 0;
    }

    async revoke(id: string): Promise<void> {
        await getPrismaClient().refreshToken.updateMany({
            where: { id, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }

    async revokeAllForPerson(personId: number): Promise<void> {
        await getPrismaClient().refreshToken.updateMany({
            where: { personId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }

    async deleteExpired(): Promise<void> {
        await getPrismaClient().refreshToken.deleteMany({
            where: { expiresAt: { lt: new Date() } },
        });
    }
}
