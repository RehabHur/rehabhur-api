import type { ProgramStatus } from "../generated/prisma/client.js";

export interface Program {
  id: number;
  name: string;
  status: ProgramStatus;
  createdAt: Date;
  updatedAt: Date;
  studentId: number;
  patientId: number;
  exercises?: any[];
}