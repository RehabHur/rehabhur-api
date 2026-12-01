import { describe, expect, it } from "vitest";

import { ExerciseRepository } from "../repository/exercises.repository.js";
import { ProgramRepository, type ProgramRecord } from "../repository/program.repository.js";
import { ProgramService } from "./program.service.js";

class TestProgramRepository extends ProgramRepository {
  readonly program = {
    id: 12,
    status: "DRAFT",
    createdById: 7,
    studentId: 3,
  } as ProgramRecord;
  patientAssignedToStudent = true;

  override async findById(id: number): Promise<ProgramRecord | null> {
    return id === this.program.id ? this.program : null;
  }

  override async patientExists(): Promise<boolean> {
    return true;
  }

  override async findStudentIdByPersonId(): Promise<number> {
    return 3;
  }

  override async isPatientAssignedToStudent(): Promise<boolean> {
    return this.patientAssignedToStudent;
  }

  override async assignPatient(): Promise<ProgramRecord> {
    return this.program;
  }
}

const makeService = (repository: TestProgramRepository) =>
  new ProgramService(repository, new ExerciseRepository());

describe("ProgramService.assignPatient", () => {
  it("permite al estudiante creador asignar un paciente que tiene asignado", async () => {
    const repository = new TestProgramRepository();

    await expect(
      makeService(repository).assignPatient(12, 4, { id: 7, role: "estudiante" }),
    ).resolves.toMatchObject({ id: 12 });
  });

  it("impide que un docente asigne pacientes directamente a un programa", async () => {
    const repository = new TestProgramRepository();

    await expect(
      makeService(repository).assignPatient(12, 4, { id: 7, role: "docente" }),
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
  });

  it("impide asignar al programa pacientes que no estén asignados al estudiante", async () => {
    const repository = new TestProgramRepository();
    repository.patientAssignedToStudent = false;

    await expect(
      makeService(repository).assignPatient(12, 4, { id: 7, role: "estudiante" }),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "PATIENT_NOT_ASSIGNED_TO_STUDENT",
    });
  });

  it("impide que otro estudiante modifique la asignación del programa", async () => {
    const repository = new TestProgramRepository();

    await expect(
      makeService(repository).assignPatient(12, 4, { id: 8, role: "estudiante" }),
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
  });
});
