import type { Role } from "../models/role.model.js";

export interface ClinicalCommentResponseDto {
  id: number;
  programId: number;
  authorId: number;
  authorRole: Role;
  authorName: string;
  authorLastName: string;
  message: string;
  createdAt: string;
}

export function toClinicalCommentResponseDto(comment: any): ClinicalCommentResponseDto {
  return {
    id: comment.id,
    programId: comment.programId,
    authorId: comment.authorId,
    authorRole: comment.authorRole,
    authorName: comment.author?.firstName ?? "Desconocido",
    authorLastName: comment.author?.lastName ?? "",
    message: comment.message,
    createdAt: comment.createdAt.toISOString(),
  };
}