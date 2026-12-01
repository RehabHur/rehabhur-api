import { z } from "zod";
import { paginationQuerySchema } from "./pagination.schema.js";

// Las fechas de programa son días calendario: las guardamos al mediodía UTC
// para que no se corran un día al mostrarlas en cualquier zona horaria.
const programDateSchema = z.coerce.date().transform((date) => {
  const normalized = new Date(date);
  normalized.setUTCHours(12, 0, 0, 0);
  return normalized;
});

const programExerciseSchema = z.object({
  exerciseId: z.number().int().positive(),
  series: z.number().int().positive().max(100).default(3),
  repetitions: z.number().int().positive().max(1000).default(10),
  order: z.number().int().min(0).optional(),
});

export const createProgramSchema = z.object({
  name: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres"),
  difficulty: z.string().trim().min(1, "La dificultad es obligatoria"),
  date: programDateSchema.optional(),
  studentId: z.number().int().positive().optional(),
  exercises: z
    .array(programExerciseSchema)
    .min(1, "Debe incluir al menos un ejercicio"),
});

export const updateProgramSchema = z
  .object({
    name: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres").optional(),
    difficulty: z.string().trim().min(1).optional(),
    date: programDateSchema.optional(),
    exercises: z
      .array(programExerciseSchema)
      .min(1, "Debe incluir al menos un ejercicio")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Debes enviar al menos un campo para actualizar",
  });

export const updateProgramStatusSchema = z.object({
  status: z.enum(["DRAFT", "PENDING", "APPROVED", "REJECTED"]),
});

export const assignPatientSchema = z.object({
  patientId: z.number().int().positive(),
});

export const listProgramsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().optional(),
  status: z.enum(["DRAFT", "PENDING", "APPROVED", "REJECTED"]).optional(),
  studentId: z.coerce.number().int().positive().optional(),
  patientId: z.coerce.number().int().positive().optional(),
  createdById: z.coerce.number().int().positive().optional(),
});

export type CreateProgramDto = z.infer<typeof createProgramSchema>;
export type UpdateProgramDto = z.infer<typeof updateProgramSchema>;
export type UpdateProgramStatusDto = z.infer<typeof updateProgramStatusSchema>;
export type AssignPatientDto = z.infer<typeof assignPatientSchema>;
export type ListProgramsQuery = z.infer<typeof listProgramsQuerySchema>;
export type ProgramExerciseInput = z.infer<typeof programExerciseSchema>;
