import { StudentRepository } from "../repository/stuents.repository.js";
import { CommissionRepository } from "../repository/comission.repository.js";
import { PatientRepository } from "../repository/patients.repository.js";
import { TeacherRepository } from "../repository/teacher.repository.js";
import type { Student } from "../models/student.model.js";
import type { Patient } from "../models/patient.model.js";
import type {
  CreateStudentDto,
  ListStudentsQuery,
  UpdateStudentDto,
} from "../schemas/student.schema.js";
import { AppError } from "../utils/AppError.js";
import { paginate, type PaginatedResponse } from "../utils/pagination.js";

export interface StudentActor {
  id: number;
  role: string;
}

export class StudentService {
  constructor(
    private readonly repository: StudentRepository,
    private readonly commissionRepository: CommissionRepository,
    private readonly patientRepository?: PatientRepository,
    private readonly teacherRepository?: TeacherRepository,
  ) {}

  async findAll(
    query: ListStudentsQuery = { page: 1, limit: 10 },
  ): Promise<PaginatedResponse<Student>> {
    const search = query.search?.toLowerCase();

    const students = await this.repository.findAll();

    const matchesSearch = search
      ? students.filter((student) =>
          [student.name, student.last_name, student.email, student.dni].some(
            (value) => value.toLowerCase().includes(search),
          ),
        )
      : students;

    const filtered = query.commissionId
      ? matchesSearch.filter((student) => student.commissionId === query.commissionId)
      : matchesSearch;

    return paginate(filtered, query);
  }

  async findById(id: number): Promise<Student> {
    const student = await this.repository.findById(id);
    if (!student) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "No se encontró el estudiante");
    }
    return student;
  }

  async create(data: CreateStudentDto): Promise<Student> {
    const existingByEmail = await this.repository.findByEmail(data.email);
    if (existingByEmail) {
      throw new AppError(
        400,
        "DUPLICATE_EMAIL",
        "Ya existe un estudiante registrado con este correo electrónico",
      );
    }

    const existingByDni = await this.repository.findByDni(data.dni);
    if (existingByDni) {
      throw new AppError(
        400,
        "DUPLICATE_DNI",
        "Ya existe un estudiante registrado con este DNI",
      );
    }

    if (data.commissionId !== undefined && data.commissionId !== null) {
      await this.commissionRepository.findById(data.commissionId);
    }

    return this.repository.create(data);
  }

  async update(id: number, data: UpdateStudentDto): Promise<Student> {
    const current = await this.findById(id);

    if (data.email !== undefined && data.email !== current.email) {
      const existingByEmail = await this.repository.findByEmail(data.email);
      if (existingByEmail && existingByEmail.id !== id) {
        throw new AppError(
          400,
          "DUPLICATE_EMAIL",
          "Ya existe otro estudiante registrado con este correo electrónico",
        );
      }
    }

    if (data.dni !== undefined && data.dni !== current.dni) {
      const existingByDni = await this.repository.findByDni(data.dni);
      if (existingByDni && existingByDni.id !== id) {
        throw new AppError(
          400,
          "DUPLICATE_DNI",
          "Ya existe otro estudiante registrado con este DNI",
        );
      }
    }

    if (data.commissionId !== undefined && data.commissionId !== null) {
      await this.commissionRepository.findById(data.commissionId);
    }

    return this.repository.update(id, data);
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);
    await this.repository.delete(id);
  }


async findMyPatients(personId?: number): Promise<Patient[]> {
    if (!personId) {
      throw new AppError(401, "UNAUTHORIZED", "Se requiere un token de acceso");
    }

    const student = await this.repository.findByPersonId(personId);
    if (!student) {
      throw new AppError(
        404,
        "STUDENT_NOT_FOUND",
        "No se encontró el perfil de estudiante para el usuario autenticado",
      );
    }

    return student.patients ?? [];
  }

  async addPatients(
    studentId: number,
    patientIds: number[],
    actor?: StudentActor,
  ): Promise<Student> {
    const student = await this.assertCanManageStudentPatients(studentId, actor);

    if (this.patientRepository) {
      for (const patientId of patientIds) {
        const patient = await this.patientRepository.findById(patientId);
        if (!patient) {
          throw new AppError(
            404,
            "PATIENT_NOT_FOUND",
            `No se encontró el paciente con id ${patientId}`,
          );
        }

        if (patient.commissionId !== student.commissionId) {
          throw new AppError(
            400,
            "COMMISSION_MISMATCH",
            `El paciente con id ${patientId} no pertenece a la misma comisión que el estudiante`,
          );
        }
      }
    }

    return this.repository.addPatients(studentId, patientIds);
  }

  async removePatients(
    studentId: number,
    patientIds: number[],
    actor?: StudentActor,
  ): Promise<Student> {
    const student = await this.assertCanManageStudentPatients(studentId, actor);
    await this.validatePatientsExist(patientIds);

    const assignedIds = new Set((student.patients ?? []).map((p) => p.id));
    for (const patientId of patientIds) {
      if (!assignedIds.has(patientId)) {
        throw new AppError(
          400,
          "PATIENT_NOT_ASSIGNED",
          `El paciente con id ${patientId} no está asignado a este estudiante`,
        );
      }
    }

    return this.repository.removePatients(studentId, patientIds);
  }

  private async assertCanManageStudentPatients(
    studentId: number,
    actor?: StudentActor,
  ): Promise<Student> {
    if (!actor) {
      throw new AppError(401, "UNAUTHORIZED", "Se requiere un token de acceso");
    }

    const student = await this.findById(studentId);

    if (student.commissionId == null) {
      throw new AppError(
        400,
        "STUDENT_WITHOUT_COMMISSION",
        "El estudiante debe tener una comisión asignada para gestionar pacientes",
      );
    }

    if (actor.role === "docente") {
      if (!this.teacherRepository) {
        throw new AppError(
          500,
          "TEACHER_REPOSITORY_MISSING",
          "No está configurado el repositorio de docentes",
        );
      }

      const teacher = await this.teacherRepository.findByPersonId(actor.id);
      const commission = await this.commissionRepository.findById(student.commissionId);

      const teacherCommissions = teacher?.commissions ?? [];
      const belongsToCommission =
        Boolean(teacher) &&
        Boolean(commission) &&
        teacherCommissions.some((c) => c.id === student.commissionId);

      if (!belongsToCommission) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "El docente no pertenece a la comisión del estudiante",
        );
      }
    } else if (actor.role !== "admin") {
      throw new AppError(403, "FORBIDDEN", "No tenés permisos para gestionar pacientes");
    }

    return student;
  }

  private async validatePatientsExist(patientIds: number[]): Promise<void> {
    if (!this.patientRepository) return;

    for (const patientId of patientIds) {
      const patient = await this.patientRepository.findById(patientId);
      if (!patient) {
        throw new AppError(
          404,
          "PATIENT_NOT_FOUND",
          `No se encontró el paciente con id ${patientId}`,
        );
      }
    }
  }
}