import { z } from "zod";
import { paginationQuerySchema } from "./pagination.schema.js";

export const createProgramSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  studentId: z.number().int().positive(),
  patientId: z.number().int().positive(),
  exerciseIds: z
    .array(z.number().int().positive())
    .min(1, "Debe incluir al menos un ejercicio"),
  status: z.enum(["DRAFT", "PENDING"]).default("DRAFT").optional(),
});

export const updateProgramSchema = z
  .object({
    name: z.string().trim().min(1, "El nombre es obligatorio").optional(),
    exerciseIds: z
      .array(z.number().int().positive())
      .min(1, "Debe incluir al menos un ejercicio")
      .optional(),
    status: z.enum(["DRAFT", "PENDING"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Debes enviar al menos un campo para actualizar",
  });

export const updateProgramStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  teacherId: z.number().int().positive(), //Temporal, luego sale del token
});

export const listProgramsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  studentId: z.coerce.number().int().positive().optional(),
  patientId: z.coerce.number().int().positive().optional(),
});

export type CreateProgramDto = z.infer<typeof createProgramSchema>;
export type UpdateProgramDto = z.infer<typeof updateProgramSchema>;
export type UpdateProgramStatusDto = z.infer<typeof updateProgramStatusSchema>;
export type ListProgramsQuery = z.infer<typeof listProgramsQuerySchema>;
