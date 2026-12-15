import { TeacherRepository } from "../repository/teacher.repository.js";
import { CommissionRepository } from "../repository/comission.repository.js";
import { StudentRepository } from "../repository/stuents.repository.js";
import { PatientRepository } from "../repository/patients.repository.js";
import { Teacher } from "../models/teacher.model.js";
import { Student } from "../models/student.model.js";
import {
  CreateTeacherDto,
  ListTeachersQuery,
  UpdateTeacherDto,
} from "../schemas/teacher.schema.js";
import { AppError } from "../utils/AppError.js";
import { paginate, type PaginatedResponse } from "../utils/pagination.js";

export class TeacherService {
  constructor(
    private readonly repository: TeacherRepository,
    private readonly commissionRepository: CommissionRepository,
    private readonly studentRepository: StudentRepository,
    private readonly patientRepository: PatientRepository,
  ) { }

  async findAll(
    query: ListTeachersQuery = { page: 1, limit: 10 },
  ): Promise<PaginatedResponse<Teacher>> {
    const search = query.search?.toLowerCase();

    const teachers = await this.repository.findAll();

    const matchesSearch = search
      ? teachers.filter((teacher) =>
        [teacher.name, teacher.last_name, teacher.email, teacher.dni].some(
          (value) => value.toLowerCase().includes(search),
        ),
      )
      : teachers;

    return paginate(matchesSearch, query);
  }

  async findById(id: number): Promise<Teacher> {
    const teacher = await this.repository.findById(id);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "No se encontró el docente");
    }
    return teacher;
  }

  async create(data: CreateTeacherDto): Promise<Teacher> {
    const existingByEmail = await this.repository.findByEmail(data.email);
    if (existingByEmail) {
      throw new AppError(
        400,
        "DUPLICATE_EMAIL",
        "Ya existe un docente registrado con este correo electrónico",
      );
    }

    const existingByDni = await this.repository.findByDni(data.dni);
    if (existingByDni) {
      throw new AppError(
        400,
        "DUPLICATE_DNI",
        "Ya existe un docente registrado con este DNI",
      );
    }

    if (data.commissionIds && data.commissionIds.length > 0) {
      const foundCommissions = await this.commissionRepository.findByIds(
        data.commissionIds,
      );

      if (foundCommissions.length !== data.commissionIds.length) {
        const foundIds = new Set(foundCommissions.map((c) => c.id));
        const missingIds = data.commissionIds.filter((id) => !foundIds.has(id));

        throw new AppError(
          404,
          "COMMISSION_NOT_FOUND",
          `Las siguientes comisiones no existen: ${missingIds.join(", ")}`,
        );
      }
    }

    return this.repository.create(data);
  }

  async update(id: number, data: UpdateTeacherDto): Promise<Teacher> {
    const current = await this.findById(id);
    if (data.email !== undefined && data.email !== current.email) {
      const existingByEmail = await this.repository.findByEmail(data.email);
      if (existingByEmail && existingByEmail.id !== id) {
        throw new AppError(
          400,
          "DUPLICATE_EMAIL",
          "Ya existe otro docente registrado con este correo electrónico",
        );
      }
    }

    if (data.dni !== undefined && data.dni !== current.dni) {
      const existingByDni = await this.repository.findByDni(data.dni);
      if (existingByDni && existingByDni.id !== id) {
        throw new AppError(
          400,
          "DUPLICATE_DNI",
          "Ya existe otro docente registrado con este DNI",
        );
      }
    }
    return this.repository.update(id, data);
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);
    await this.repository.delete(id);
  }

  async addCommissions(id: number, commissionIds: number[]): Promise<Teacher> {
    await this.findById(id);
    await this.validateCommissions(commissionIds);

    return this.repository.addCommissions(id, commissionIds);
  }


  async removeCommissions(id: number, commissionIds: number[]): Promise<Teacher> {
    await this.findById(id);
    await this.validateCommissions(commissionIds);

    return this.repository.removeCommissions(id, commissionIds);
  }

  private async validateCommissions(commissionIds: number[]): Promise<void> {
    const foundCommissions =
      await this.commissionRepository.findByIds(commissionIds);

    if (foundCommissions.length !== commissionIds.length) {
      const foundIds = new Set(foundCommissions.map((c) => c.id));
      const missingIds = commissionIds.filter((id) => !foundIds.has(id));

      throw new AppError(
        404,
        "COMMISSION_NOT_FOUND",
        `Las siguientes comisiones no existen: ${missingIds.join(", ")}`,
      );
    }
  }


  async assignPatientsToStudent(
    personId: number,
    studentId: number,
    patientIds: number[],
  ): Promise<Student> {
    if (!this.studentRepository || !this.patientRepository) {
      throw new AppError(
        500,
        "INTERNAL_SERVER_ERROR",
        "Repositorios de estudiante o paciente no configurados",
      );
    }

    await this.validateSharedCommission(personId, studentId, patientIds);

    return this.studentRepository.addPatients(studentId, patientIds);
  }

  async removePatientsFromStudent(
    personId: number,
    studentId: number,
    patientIds: number[],
  ): Promise<Student> {
    if (!this.studentRepository || !this.patientRepository) {
      throw new AppError(
        500,
        "INTERNAL_SERVER_ERROR",
        "Repositorios de estudiante o paciente no configurados",
      );
    }

    await this.validateSharedCommission(personId, studentId, patientIds);

    return this.studentRepository.removePatients(studentId, patientIds);
  }

  private async validateSharedCommission(
    personId: number,
    studentId: number,
    patientIds: number[],
  ): Promise<void> {
    
    const teacher = await this.repository.findByPersonId(personId);
    if (!teacher) {
      throw new AppError(
        404,
        "TEACHER_NOT_FOUND",
        "No se encontró un perfil de docente asociado a tu usuario",
      );
    }

    const teacherCommissions = teacher.commissions ?? [];
    if (teacherCommissions.length === 0) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "El docente no tiene comisiones asignadas",
      );
    }


    const student = await this.studentRepository!.findById(studentId);
    if (!student) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "No se encontró el estudiante");
    }

    if (student.commissionId === null || student.commissionId === undefined) {
      throw new AppError(
        400,
        "STUDENT_WITHOUT_COMMISSION",
        "El estudiante no tiene una comisión asignada",
      );
    }


    const teacherBelongsToStudentCommission = teacherCommissions.some(
      (commission) => commission.id === student.commissionId,
    );

    if (!teacherBelongsToStudentCommission) {
      throw new AppError(
        403,
        "COMMISSION_MISMATCH",
        "No tenés permisos para gestionar estudiantes de otra comisión",
      );
    }


    for (const patientId of patientIds) {
      const patient = await this.patientRepository!.findById(patientId);
      if (!patient) {
        throw new AppError(
          404,
          "PATIENT_NOT_FOUND",
          `No se encontró el paciente con id ${patientId}`,
        );
      }

      if (patient.commissionId !== student.commissionId) {
        throw new AppError(
          403,
          "COMMISSION_MISMATCH",
          `El paciente con id ${patientId} no pertenece a la misma comisión del estudiante`,
        );
      }
    }
  }
}
