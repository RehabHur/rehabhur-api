import { ProgramRepository } from "../repository/program.repository.js";
import { StudentRepository } from "../repository/stuents.repository.js";
import { ExerciseRepository } from "../repository/exercises.repository.js";
import { Program } from "../models/program.model.js";
import {
  CreateProgramDto,
  ListProgramsQuery,
  UpdateProgramDto,
  UpdateProgramStatusDto,
} from "../schemas/program.schema.js";
import { AppError } from "../utils/AppError.js";
import { paginate, type PaginatedResponse } from "../utils/pagination.js";

export class ProgramService {
  constructor(
    private readonly repository: ProgramRepository,
    private readonly studentRepository: StudentRepository,
    private readonly exerciseRepository: ExerciseRepository,
  ) {}

  async findAll(
    query: ListProgramsQuery = { page: 1, limit: 10 },
  ): Promise<PaginatedResponse<Program>> {
    const programs = await this.repository.findAll();

    let filtered = programs;
    if (query.search) {
      const search = query.search.toLowerCase();
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(search));
    }
    if (query.status) {
      filtered = filtered.filter((p) => p.status === query.status);
    }
    if (query.studentId) {
      filtered = filtered.filter((p) => p.studentId === query.studentId);
    }
    if (query.patientId) {
      filtered = filtered.filter((p) => p.patientId === query.patientId);
    }

    return paginate(filtered, query);
  }

  async findById(id: number): Promise<Program> {
    const program = await this.repository.findById(id);
    if (!program) {
      throw new AppError(
        404,
        "PROGRAM_NOT_FOUND",
        "No se encontró el programa",
      );
    }
    return program;
  }

  async create(data: CreateProgramDto): Promise<Program> {
    const student = await this.studentRepository.findById(data.studentId);
    if (!student) {
      throw new AppError(
        404,
        "STUDENT_NOT_FOUND",
        "No se encontró el estudiante",
      );
    }

    const patientIds = student.patients?.map((p) => p.id) || [];
    if (!patientIds.includes(data.patientId)) {
      throw new AppError(
        403,
        "PATIENT_NOT_ASSOCIATED",
        "El paciente no está asociado a este estudiante",
      );
    }

    for (const exerciseId of data.exerciseIds) {
      const exercise = await this.exerciseRepository.findById(exerciseId);
      if (!exercise) {
        throw new AppError(
          404,
          "EXERCISE_NOT_FOUND",
          `No se encontró el ejercicio con id ${exerciseId}`,
        );
      }
    }

    return this.repository.create(data);
  }

  async update(id: number, data: UpdateProgramDto): Promise<Program> {
    const current = await this.findById(id);

    if (current.status !== "DRAFT" && current.status !== "REJECTED") {
      throw new AppError(
        400,
        "PROGRAM_NOT_EDITABLE",
        "Solo se pueden editar programas en borrador o rechazados",
      );
    }

    if (data.exerciseIds) {
      for (const exerciseId of data.exerciseIds) {
        const exercise = await this.exerciseRepository.findById(exerciseId);
        if (!exercise) {
          throw new AppError(
            404,
            "EXERCISE_NOT_FOUND",
            `No se encontró el ejercicio con id ${exerciseId}`,
          );
        }
      }
    }

    return this.repository.update(id, data);
  }

  async updateStatus(
    id: number,
    data: UpdateProgramStatusDto,
  ): Promise<Program> {
    const current = await this.findById(id);

    if (current.status !== "PENDING") {
      throw new AppError(
        400,
        "INVALID_STATUS",
        "Solo se pueden evaluar programas pendientes",
      );
    }

    const isAuthorized = await this.repository.isTeacherInStudentCommission(
      data.teacherId,
      current.studentId,
    );
    if (!isAuthorized) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "El docente no pertenece a la comisión del estudiante",
      );
    }

    return this.repository.updateStatus(id, data.status);
  }

  async delete(id: number): Promise<void> {
    const program = await this.findById(id);

    if (!program) {
      throw new AppError(403, "FORBIDDEN", "Docente no encontrado");
    }

    await this.repository.delete(id);
  }
}
