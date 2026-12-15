import { PatientRepository } from "../repository/patients.repository.js";
import { StudentRepository } from "../repository/stuents.repository.js";
import { CommissionRepository } from "../repository/comission.repository.js";
import { Patient } from "../models/patient.model.js";
import { Program } from "../models/program.model.js";
import {
  CreatePatientDto,
  ListPatientsQuery,
  UpdatePatientDto,
} from "../schemas/patient.schema.js";
import { AppError } from "../utils/AppError.js";
import { paginate, type PaginatedResponse } from "../utils/pagination.js";
import type { Role } from "../models/role.model.js";

type PatientListActor = { id: number; role: Role };

export class PatientService {
  constructor(
    private readonly repository: PatientRepository,
    private readonly studentRepository?: StudentRepository,
    private readonly comissionRepository?: CommissionRepository,
  ) {}

  async findAll(
    query: ListPatientsQuery = { page: 1, limit: 10 },
    actor: PatientListActor,
  ): Promise<PaginatedResponse<Patient>> {
    const search = query.search?.toLowerCase();

    const patients =
      actor.role === "estudiante"
        ? await this.repository.findAllForStudent(actor.id)
        : await this.repository.findAll();

    const matchesSearch = search
      ? patients.filter((patient) =>
          [patient.name, patient.last_name, patient.email, patient.dni].some(
            (value) => value.toLowerCase().includes(search),
          ),
        )
      : patients;

    return paginate(matchesSearch, query);
  }

  async findById(id: number): Promise<Patient> {
    const patient = await this.repository.findById(id);
    if (!patient) {
      throw new AppError(
        404,
        "PATIENT_NOT_FOUND",
        "No se encontró el paciente",
      );
    }
    return patient;
  }

  async create(data: CreatePatientDto): Promise<Patient> {
    const existingByEmail = await this.repository.findByEmail(data.email);
    if (existingByEmail) {
      throw new AppError(
        400,
        "DUPLICATE_EMAIL",
        "Ya existe un paciente registrado con este correo electrónico",
      );
    }

    const existingByDni = await this.repository.findByDni(data.dni);
    if (existingByDni) {
      throw new AppError(
        400,
        "DUPLICATE_DNI",
        "Ya existe un paciente registrado con este DNI",
      );
    }

    if (data.commissionId !== undefined) {
      await this.validateCommissionExists(data.commissionId);
    }

    if (data.studentIds?.length) {
      await this.validateStudentsExist(data.studentIds);
    }

    return this.repository.create(data);
  }

  async update(id: number, data: UpdatePatientDto): Promise<Patient> {
    const current = await this.findById(id);

    if (data.email !== undefined && data.email !== current.email) {
      const existingByEmail = await this.repository.findByEmail(data.email);
      if (existingByEmail && existingByEmail.id !== id) {
        throw new AppError(
          400,
          "DUPLICATE_EMAIL",
          "Ya existe otro paciente registrado con este correo electrónico",
        );
      }
    }

    if (data.dni !== undefined && data.dni !== current.dni) {
      const existingByDni = await this.repository.findByDni(data.dni);
      if (existingByDni && existingByDni.id !== id) {
        throw new AppError(
          400,
          "DUPLICATE_DNI",
          "Ya existe otro paciente registrado con este DNI",
        );
      }
    }

    if (typeof data.commissionId === "number") {
      await this.validateCommissionExists(data.commissionId);
    }

    if (data.studentIds?.length) {
      await this.validateStudentsExist(data.studentIds);
    }

    return this.repository.update(id, data);
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);
    await this.repository.delete(id);
  }

  async addStudents(patientId: number, studentIds: number[]): Promise<Patient> {
    await this.findById(patientId);
    await this.validateStudentsExist(studentIds);
    return this.repository.addStudents(patientId, studentIds);
  }

  async removeStudents(
    patientId: number,
    studentIds: number[],
  ): Promise<Patient> {
    await this.findById(patientId);
    await this.validateStudentsExist(studentIds);
    return this.repository.removeStudents(patientId, studentIds);
  }

  async assignCommission(
    patientId: number,
    commissionId: number | null,
  ): Promise<Patient> {
    await this.findById(patientId);

    if (commissionId !== null) {
      await this.validateCommissionExists(commissionId);
    }

    return this.repository.assignCommission(patientId, commissionId);
  }

  private async validateStudentsExist(studentIds: number[]): Promise<void> {
    if (!this.studentRepository) return;

    for (const studentId of studentIds) {
      const student = await this.studentRepository.findById(studentId);
      if (!student) {
        throw new AppError(
          404,
          "STUDENT_NOT_FOUND",
          `No se encontró el estudiante con id ${studentId}`,
        );
      }
    }
  }

  async findPrograms(patientId: number): Promise<Program[]> {
    await this.findById(patientId);

    return this.repository!.findProgramsByPatient(patientId);
  }

  private async validateCommissionExists(commissionId: number): Promise<void> {
    if (!this.comissionRepository) return;

    const commission = await this.comissionRepository.findById(commissionId);
    if (!commission) {
      throw new AppError(
        404,
        "COMMISSION_NOT_FOUND",
        `No se encontró la comisión con id ${commissionId}`,
      );
    }
  }
}
