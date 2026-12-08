import type { ExerciseRepository } from "../repository/exercises.repository.js";
import type { ProgramRepository, ProgramRecord } from "../repository/program.repository.js";
import type { Role } from "../models/role.model.js";
import type {
  CreateProgramDto,
  ListProgramsQuery,
  ProgramExerciseInput,
  UpdateProgramDto,
} from "../schemas/program.schema.js";
import { AppError } from "../utils/AppError.js";
import { paginate, type PaginatedResponse } from "../utils/pagination.js";

export interface ProgramActor {
  id: number;
  role: Role;
}

export class ProgramService {
  constructor(
    private readonly repository: ProgramRepository,
    private readonly exerciseRepository: ExerciseRepository,
  ) { }

  async findAll(
    query: ListProgramsQuery = { page: 1, limit: 10 },
    actor: ProgramActor,
  ): Promise<PaginatedResponse<ProgramRecord>> {
    const scoped: ListProgramsQuery = { ...query };

    if (actor.role === "estudiante") {
      const studentId = await this.repository.findStudentIdByPersonId(actor.id);
      if (!studentId) {
        return paginate([], query);
      }
      scoped.studentId = studentId;
    }

    if (actor.role === "paciente") {
      const patientId = await this.repository.findPatientIdByPersonId(actor.id);
      if (!patientId) {
        return paginate([], query);
      }
      scoped.patientId = patientId;
      scoped.status = "APPROVED";
    }

    const programs = await this.repository.findAll(scoped);
    return paginate(programs, query);
  }

  async findById(id: number): Promise<ProgramRecord> {
    return this.findOrThrow(id);
  }

  async create(data: CreateProgramDto, actor: ProgramActor): Promise<ProgramRecord> {
    if (actor.role !== "estudiante") {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Solo un estudiante puede crear programas de ejercicios",
      );
    }

    const studentId = await this.repository.findStudentIdByPersonId(actor.id);
    if (!studentId) {
      throw new AppError(
        403,
        "STUDENT_PROFILE_NOT_FOUND",
        "El usuario no tiene un perfil de estudiante asociado",
      );
    }

    await this.validateExercises(data.exercises);

    return this.repository.create(data, actor.id, studentId);
  }

  async update(
    id: number,
    data: UpdateProgramDto,
    actor: ProgramActor,
  ): Promise<ProgramRecord> {
    const current = await this.findOrThrow(id);

    if (current.status !== "DRAFT" && current.status !== "REJECTED") {
      throw new AppError(
        400,
        "PROGRAM_NOT_EDITABLE",
        "Solo se pueden editar programas en borrador o rechazados",
      );
    }

    this.assertOwnerOrAdmin(current, actor);

    if (data.exercises) {
      await this.validateExercises(data.exercises);
    }

    const updated = await this.repository.update(id, data);


    if (updated.status === "REJECTED") {
      return this.repository.updateStatus(id, "DRAFT");
    }

    return updated;
  }

  async updateStatus(
    id: number,
    status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED",
    actor: ProgramActor,
    comment?: string, // NUEVO parámetro
  ): Promise<ProgramRecord> {
    const current = await this.findOrThrow(id);
    const isAdmin = actor.role === "admin";
    const isTeacher = actor.role === "docente";
    const trimmedComment = comment?.trim() || null;

    if (status === "PENDING") {
      if (!(isAdmin || current.createdById === actor.id)) {
        throw new AppError(403, "FORBIDDEN", "No podés enviar este programa a revisión");
      }
      if (current.status !== "DRAFT" && current.status !== "REJECTED") {
        throw new AppError(400, "INVALID_STATUS", "Solo se envían a revisión borradores o rechazados");
      }
      if ((current.assignments?.length ?? 0) === 0) {
        throw new AppError(
          400,
          "PROGRAM_WITHOUT_PATIENT",
          "Debes asignar al menos un paciente antes de enviar el programa a revisión",
        );
      }

      const updated = await this.repository.updateStatus(id, status);

      // Guardar feedback académico (solo si es estudiante creador, aunque el admin también podría)
      if (current.studentId) {
        await this.repository.createAcademicFeedback({
          programId: id,
          studentId: current.studentId,
          teacherId: null,
          teacherName: null,
          teacherLastName: null,
          authorRole: actor.role,
          programStatus: "PENDING",
          message: trimmedComment,
        });
      }

      return updated;
    }

    if (status === "APPROVED" || status === "REJECTED") {
      if (!(isAdmin || isTeacher)) {
        throw new AppError(403, "FORBIDDEN", "Solo docentes o administradores evalúan programas");
      }
      if (current.status !== "PENDING") {
        throw new AppError(400, "INVALID_STATUS", "Solo se evalúan programas pendientes");
      }

      let teacherName = null;
      let teacherLastName = null;
      let teacherId = null;

      if (isTeacher && !isAdmin) {
        teacherId = await this.repository.findTeacherIdByPersonId(actor.id);
        if (teacherId && current.studentId) {
          const commissionId = await this.repository.findStudentCommissionId(current.studentId);
          if (commissionId) {
            const belongs = await this.repository.isTeacherInCommission(teacherId, commissionId);
            if (!belongs) {
              throw new AppError(
                403,
                "FORBIDDEN",
                "El docente no pertenece a la comisión del estudiante",
              );
            }
          }
        }
        // Obtener nombre del docente para el snapshot (podrías necesitar un query extra o usar el actor si lo tienes)
        // Asumiremos que tienes forma de obtenerlo, o lo dejamos null por ahora.
      }

      const updated = await this.repository.updateStatus(id, status);

      // Guardar feedback académico SIEMPRE (con o sin comentario)
      if (current.studentId) {
        await this.repository.createAcademicFeedback({
          programId: id,
          studentId: current.studentId,
          teacherId,
          teacherName,
          teacherLastName,
          authorRole: actor.role,
          programStatus: status,
          message: trimmedComment,
        });
      }

      return updated;
    }

    if (!(isAdmin || current.createdById === actor.id)) {
      throw new AppError(403, "FORBIDDEN", "No podés devolver este programa a borrador");
    }
    return this.repository.updateStatus(id, status);
  }

  async assignPatient(
    id: number,
    patientId: number,
    actor: ProgramActor,
  ): Promise<ProgramRecord> {
    const current = await this.findOrThrow(id);
    const studentId = await this.assertStudentOwner(current, actor);

    if (current.status !== "DRAFT" && current.status !== "REJECTED") {
      throw new AppError(
        400,
        "PROGRAM_NOT_EDITABLE",
        "Solo se pueden modificar asignaciones de programas en borrador o rechazados",
      );
    }

    if (!(await this.repository.patientExists(patientId))) {
      throw new AppError(404, "PATIENT_NOT_FOUND", "No se encontró el paciente");
    }

    if (
      !(await this.repository.isPatientAssignedToStudent(patientId, studentId))
    ) {
      throw new AppError(
        403,
        "PATIENT_NOT_ASSIGNED_TO_STUDENT",
        "Solo podés asignar pacientes que el docente te haya asignado",
      );
    }

    return this.repository.assignPatient(id, patientId);
  }

  async unassignPatient(
    id: number,
    patientId: number,
    actor: ProgramActor,
  ): Promise<ProgramRecord> {
    const current = await this.findOrThrow(id);
    const studentId = await this.assertStudentOwner(current, actor);
    await this.assertStudentOwner(current, actor);
    if (current.status !== "DRAFT" && current.status !== "REJECTED") {
      throw new AppError(
        400,
        "PROGRAM_NOT_EDITABLE",
        "Solo se pueden modificar asignaciones de programas en borrador o rechazados",
      );
    }


    if (!(await this.repository.patientExists(patientId))) {
      throw new AppError(404, "PATIENT_NOT_FOUND", "No se encontró el paciente");
    }

    if (
      !(await this.repository.isPatientAssignedToStudent(patientId, studentId))
    ) {
      throw new AppError(
        403,
        "PATIENT_NOT_ASSIGNED_TO_STUDENT",
        "Solo podés asignar pacientes que el docente te haya asignado",
      );
    }

    return this.repository.unassignPatient(id, patientId);
  }

  async delete(id: number, actor: ProgramActor): Promise<void> {
    const current = await this.findOrThrow(id);
    this.assertOwnerOrAdmin(current, actor);
    await this.repository.delete(id);
  }

  private assertOwnerOrAdmin(program: ProgramRecord, actor: ProgramActor): void {
    if (actor.role === "admin") return;
    if (program.createdById !== actor.id) {
      throw new AppError(403, "FORBIDDEN", "No podés modificar este programa");
    }
  }

  private async assertStudentOwner(program: ProgramRecord, actor: ProgramActor): Promise<number> {
    if (actor.role !== "estudiante" || program.createdById !== actor.id) {
      throw new AppError(403, "FORBIDDEN", "Solo el estudiante creador puede asignar pacientes a este programa");
    }

    const studentId = await this.repository.findStudentIdByPersonId(actor.id);
    if (!studentId || program.studentId !== studentId) {
      throw new AppError(403, "FORBIDDEN", "El programa no está asociado al perfil del estudiante");
    }

    return studentId;
  }

  private async validateExercises(exercises: ProgramExerciseInput[]): Promise<void> {
    for (const item of exercises) {
      const exercise = await this.exerciseRepository.findById(item.exerciseId);
      if (!exercise) {
        throw new AppError(
          404,
          "EXERCISE_NOT_FOUND",
          `No se encontró el ejercicio con id ${item.exerciseId}`,
        );
      }
    }
  }

  private async findOrThrow(id: number): Promise<ProgramRecord> {
    const program = await this.repository.findById(id);
    if (!program) {
      throw new AppError(404, "PROGRAM_NOT_FOUND", "No se encontró el programa");
    }
    return program;
  }


  
  async addClinicalComment(
    programId: number,
    message: string,
    actor: ProgramActor,
  ) {
    const program = await this.findOrThrow(programId);

    if (program.status !== "APPROVED") {
      throw new AppError(400, "PROGRAM_NOT_APPROVED", "El programa debe estar aprobado para recibir comentarios clínicos");
    }

    if (actor.role === "paciente") {
      const patientId = await this.repository.findPatientIdByPersonId(actor.id);
      if (!patientId) throw new AppError(403, "FORBIDDEN", "No tenés perfil de paciente");

      const assigned = await this.repository.isPatientAssignedToProgram(patientId, programId);
      if (!assigned) throw new AppError(403, "FORBIDDEN", "No tenés asignado este programa");
    } else if (actor.role === "estudiante") {
      const studentId = await this.repository.findStudentIdByPersonId(actor.id);
      if (!studentId || program.studentId !== studentId) {
        throw new AppError(403, "FORBIDDEN", "El programa no es tuyo");
      }
    } else {
      throw new AppError(403, "FORBIDDEN", "Rol no autorizado para comentar clínicamente");
    }

    return this.repository.createClinicalComment({
      programId,
      authorId: actor.id,
      authorRole: actor.role as "estudiante" | "paciente",
      message,
    });
  }

  
  async getClinicalComments(programId: number, actor: ProgramActor) {
    const program = await this.findOrThrow(programId);

    if (actor.role === "paciente") {
      const patientId = await this.repository.findPatientIdByPersonId(actor.id);
      const assigned = patientId ? await this.repository.isPatientAssignedToProgram(patientId, programId) : false;
      if (!assigned) throw new AppError(403, "FORBIDDEN", "No tenés asignado este programa");
    } else if (actor.role === "estudiante") {
      const studentId = await this.repository.findStudentIdByPersonId(actor.id);
      if (!studentId || program.studentId !== studentId) {
        throw new AppError(403, "FORBIDDEN", "El programa no es tuyo");
      }
    } else if (actor.role === "docente") {
      const teacherId = await this.repository.findTeacherIdByPersonId(actor.id);
      const commissionId = program.studentId ? await this.repository.findStudentCommissionId(program.studentId) : null;
      const inCommission = teacherId && commissionId ? await this.repository.isTeacherInCommission(teacherId, commissionId) : false;
      if (!inCommission) throw new AppError(403, "FORBIDDEN", "No pertenecés a la comisión del programa");
    }

    return this.repository.findClinicalCommentsByProgram(programId);
  }


  async getAcademicFeedback(programId: number, actor: ProgramActor) {
    const program = await this.findOrThrow(programId);

    if (actor.role === "estudiante") {
      const studentId = await this.repository.findStudentIdByPersonId(actor.id);
      if (!studentId || program.studentId !== studentId) {
        throw new AppError(403, "FORBIDDEN", "El programa no es tuyo");
      }
    } else if (actor.role === "docente") {
      const teacherId = await this.repository.findTeacherIdByPersonId(actor.id);
      const commissionId = program.studentId ? await this.repository.findStudentCommissionId(program.studentId) : null;
      const inCommission = teacherId && commissionId ? await this.repository.isTeacherInCommission(teacherId, commissionId) : false;
      if (!inCommission) throw new AppError(403, "FORBIDDEN", "No pertenecés a la comisión del programa");
    }

    return this.repository.findAcademicFeedbackByProgram(programId);
  }
}
