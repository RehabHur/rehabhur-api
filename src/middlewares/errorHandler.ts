import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler: RequestHandler = (req, _res, next): void => {
    next(new AppError(404, "ROUTE_NOT_FOUND", `No existe la ruta ${req.method} ${req.path}`));
};

interface PrismaLikeError {
    name?: string;
    code?: string;
    meta?: { target?: string[] | string };
}

const isPrismaKnownError = (err: unknown): err is PrismaLikeError =>
    Boolean(
        err &&
        typeof err === "object" &&
        "code" in err &&
        typeof (err as PrismaLikeError).code === "string" &&
        (err as PrismaLikeError).code!.startsWith("P"),
    );

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            error: {
                code: err.code,
                message: err.message,
                ...(err.details !== undefined && { details: err.details }),
            },
        });
        return;
    }

    if (isPrismaKnownError(err)) {
        if (err.code === "P2002") {
            const target = Array.isArray(err.meta?.target)
                ? err.meta?.target.join(", ")
                : err.meta?.target;
            res.status(409).json({
                success: false,
                error: {
                    code: "DUPLICATE_VALUE",
                    message: `Ya existe un registro con ese valor${target ? ` (${target})` : ""}`,
                },
            });
            return;
        }

        if (err.code === "P2025") {
            res.status(404).json({
                success: false,
                error: { code: "NOT_FOUND", message: "No se encontró el recurso solicitado" },
            });
            return;
        }

        if (err.code === "P2003") {
            res.status(409).json({
                success: false,
                error: {
                    code: "RELATION_CONFLICT",
                    message: "El recurso está relacionado con otros registros y no se puede modificar",
                },
            });
            return;
        }
    }

    if (err instanceof SyntaxError && "body" in err) {
        res.status(400).json({
            success: false,
            error: { code: "INVALID_JSON", message: "El cuerpo de la solicitud no es JSON válido" },
        });
        return;
    }

    console.error(err);
    res.status(500).json({
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Error interno del servidor" },
    });
};
