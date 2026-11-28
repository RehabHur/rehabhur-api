import type { Program } from "../models/program.model.js";

export interface ProgramResponseDto {
  id: number;
  name: string;
  status: string;
  createdAt: Date;
  isApproved: boolean;
  isRejected: boolean;
  patient: { id: number; name: string; last_name: string } | null;
  student: { id: number; name: string; last_name: string } | null;
  exercises: {
    id: number;
    name: string;
    bodyRegion: string;
    linkVideo: string;
  }[];
}

export function toProgramResponseDto(program: any): ProgramResponseDto {
  return {
    id: program.id,
    name: program.name,
    status: program.status,
    createdAt: program.createdAt,
    isApproved: program.status === "APPROVED",
    isRejected: program.status === "REJECTED",

    patient: program.patient
      ? {
          id: program.patient.id,
          name: program.patient.name,
          last_name: program.patient.last_name,
        }
      : null,

    student: program.student
      ? {
          id: program.student.id,
          name: program.student.name,
          last_name: program.student.last_name,
        }
      : null,

    exercises:
      program.exercises?.map((e: any) => ({
        id: e.id,
        name: e.name,
        bodyRegion: e.bodyRegion,
        linkVideo: e.linkVideo,
      })) ?? [],
  };
}
