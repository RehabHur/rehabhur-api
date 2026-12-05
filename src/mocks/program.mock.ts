import type { Program } from "../models/program.model.js";

export const initialPrograms: Program[] = [
  {
    id: 1,
    name: "Rehabilitación de Rodilla - Fase 1",
    difficulty: "Moderado",
    status: "DRAFT",
    date: new Date("2026-12-04T12:00:00.000Z"),
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    createdById: 3,
    studentId: 1,
  },
  {
    id: 2,
    name: "Movilidad de Hombro - Borrador sin paciente",
    difficulty: "Suave",
    status: "DRAFT",
    date: new Date("2026-12-05T12:00:00.000Z"),
    createdAt: new Date("2026-12-02T14:00:00.000Z"),
    updatedAt: new Date("2026-12-02T14:00:00.000Z"),
    createdById: 3,
    studentId: 1,
  },
  {
    id: 3,
    name: "Fortalecimiento Lumbar - En revisión",
    difficulty: "Intenso",
    status: "PENDING",
    date: new Date("2026-12-06T12:00:00.000Z"),
    createdAt: new Date("2026-12-03T09:30:00.000Z"),
    updatedAt: new Date("2026-12-03T11:00:00.000Z"),
    createdById: 3,
    studentId: 1,
  },
];

export const programs: Program[] = structuredClone(initialPrograms);

export function resetProgramsMock(): void {
  programs.length = 0;
  programs.push(...structuredClone(initialPrograms));
}
