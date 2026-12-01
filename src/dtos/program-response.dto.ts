import type { ProgramRecord } from "../repository/program.repository.js";

export interface ProgramExerciseResponseDto {
  id: number;
  name: string;
  series: number;
  repetitions: number;
}

export interface PatientAssignmentResponseDto {
  patientId: number;
  patientName: string;
  dni: string;
}

export interface ProgramResponseDto {
  id: number;
  name: string;
  difficulty: string;
  status: string;
  createdBy: string;
  createdById: number | null;
  date: string;
  exercises: ProgramExerciseResponseDto[];
  assignedPatients: PatientAssignmentResponseDto[];
  student: { id: number; name: string; last_name: string } | null;
}

export function toProgramResponseDto(program: ProgramRecord): ProgramResponseDto {
  return {
    id: program.id,
    name: program.name,
    difficulty: program.difficulty,
    status: program.status,
    createdBy: program.createdBy
      ? `${program.createdBy.firstName} ${program.createdBy.lastName}`
      : "Sistema",
    createdById: program.createdById,
    date: program.date.toISOString(),
    exercises: program.exercises.map((item) => ({
      id: item.exercise.id,
      name: item.exercise.name,
      series: item.series,
      repetitions: item.repetitions,
    })),
    assignedPatients: program.assignments.map((assignment) => ({
      patientId: assignment.patient.id,
      patientName: `${assignment.patient.name} ${assignment.patient.last_name}`,
      dni: assignment.patient.dni,
    })),
    student: program.student
      ? {
          id: program.student.id,
          name: program.student.name,
          last_name: program.student.last_name,
        }
      : null,
  };
}
