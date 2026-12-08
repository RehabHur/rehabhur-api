import { z } from "zod";

export const createClinicalCommentSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "El comentario no puede estar vacío")
    .max(2000, "El comentario no puede superar los 2000 caracteres"),
});


export type CreateClinicalCommentDto = z.infer<typeof createClinicalCommentSchema>;