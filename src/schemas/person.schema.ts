import { z } from "zod";
import { personRoles } from "../models/person.model.js";
import { paginationQuerySchema } from "./pagination.schema.js";

const passwordField = z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .regex(/[A-Za-z]/, "La contraseña debe incluir al menos una letra")
    .regex(/\d/, "La contraseña debe incluir al menos un número");

export const createPersonSchema = z.object({
    firstName: z.string().trim().min(1, "El nombre es obligatorio"),
    lastName: z.string().trim().min(1, "El apellido es obligatorio"),
    dni: z
        .string()
        .trim()
        .regex(/^\d{7,8}$/, "El DNI debe contener entre 7 y 8 dígitos"),
    email: z.string().trim().toLowerCase().email("El correo electrónico no es válido"),
    nationality: z.string().trim().min(1, "La nacionalidad es obligatoria").default("Argentina"),
    role: z.enum(personRoles),
    password: passwordField.optional(),
});

export const updatePersonSchema = createPersonSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "Debes enviar al menos un campo para actualizar",
    });

export const listPersonsQuerySchema = paginationQuerySchema.extend({
    search: z.string().trim().optional(),
    role: z.enum(personRoles).optional(),
});

export type CreatePersonDto = z.infer<typeof createPersonSchema>;
export type UpdatePersonDto = z.infer<typeof updatePersonSchema>;
export type ListPersonsQuery = z.infer<typeof listPersonsQuerySchema>;
