import { z } from "zod";
import { paginationQuerySchema } from "./pagination.schema.js";

export const createPatientSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  last_name: z.string().trim().min(1, "El apellido es obligatorio"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("El correo electrónico no es válido"),
  dni: z
    .string()
    .trim()
    .regex(/^\d{7,8}$/, "El DNI debe contener entre 7 y 8 dígitos"),
  commissionId: z
    .number()
    .int("El ID de la comisión debe ser un número entero")
    .positive("El ID de la comisión debe ser positivo")
    .optional(),
  studentIds: z
    .array(z.number().int().positive("El ID del estudiante debe ser positivo"))
    .optional(),
});

export const assignStudentsToPatientSchema = z.object({
  studentIds: z
    .array(z.number().int().positive("El ID del estudiante debe ser positivo"))
    .min(1, "Debe enviar al menos un studentId"),
});

export const assignCommissionToPatientSchema = z.object({
  commissionId: z
    .number("El ID de la comisión debe ser un número o null")
    .int("El ID de la comisión debe ser un número entero")
    .positive("El ID de la comisión debe ser positivo")
    .nullable(),
});

export const updatePatientSchema = createPatientSchema
  .partial()
  .extend({
    commissionId: z
      .number()
      .int("El ID de la comisión debe ser un número entero")
      .positive("El ID de la comisión debe ser positivo")
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Debes enviar al menos un campo para actualizar",
  });


export type AssignCommissionToPatientDto = z.infer<
  typeof assignCommissionToPatientSchema
>;

export const listPatientsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().optional(),
});

export type AssignStudentsToPatientDto = z.infer<
  typeof assignStudentsToPatientSchema
>;
export type CreatePatientDto = z.infer<typeof createPatientSchema>;
export type UpdatePatientDto = z.infer<typeof updatePatientSchema>;
export type ListPatientsQuery = z.infer<typeof listPatientsQuerySchema>;
