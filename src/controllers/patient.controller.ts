import type { Request, Response } from "express";

import {
  toPatientResponseDto,
  type PatientResponseDto,
} from "../dtos/patient-response.dto.js";

import {
  toProgramResponseDto,
  type ProgramResponseDto,
} from "../dtos/program-response.dto.js";
import { parseListQuery } from "../middlewares/validate.js";
import type {
  AssignStudentsToPatientDto,
  AssignCommissionToPatientDto,
  CreatePatientDto,
  ListPatientsQuery,
  UpdatePatientDto,
} from "../schemas/patient.schema.js";
import { listPatientsQuerySchema } from "../schemas/patient.schema.js";
import { PatientService } from "../services/patient.service.js";
import type { PaginatedResponse } from "../utils/pagination.js";
import { AppError } from "../utils/AppError.js";

export class PatientController {
  constructor(private readonly service: PatientService) {}

  findAll = async (
    req: Request,
    res: Response<PaginatedResponse<PatientResponseDto>>,
  ): Promise<void> => {
    const query: ListPatientsQuery = parseListQuery(
      listPatientsQuerySchema,
      req.query,
    );
    if (!req.user) {
      throw new AppError(401, "UNAUTHORIZED", "Se requiere un token de acceso");
    }
    const result = await this.service.findAll(query, {
      id: req.user.id,
      role: req.user.role,
    });
    res.status(200).json({
      data: result.data.map((patient) => toPatientResponseDto(patient)),
      meta: result.meta,
    });
  };

  findById = async (
    req: Request<{ id: string }>,
    res: Response<PatientResponseDto>,
  ): Promise<void> => {
    const patient = await this.service.findById(Number(req.params.id));
    res
      .status(200)
      .json(toPatientResponseDto(patient, { includeStudents: true }));
  };

  create = async (
    req: Request<{}, PatientResponseDto, CreatePatientDto>,
    res: Response<PatientResponseDto>,
  ): Promise<void> => {
    const created = await this.service.create(req.body);
    res.status(201).json(toPatientResponseDto(created));
  };

  update = async (
    req: Request<{ id: string }, PatientResponseDto, UpdatePatientDto>,
    res: Response<PatientResponseDto>,
  ): Promise<void> => {
    const updated = await this.service.update(Number(req.params.id), req.body);
    res.status(200).json(toPatientResponseDto(updated));
  };

  delete = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    await this.service.delete(Number(req.params.id));
    res.status(204).end();
  };

  addStudents = async (
    req: Request<
      { id: string },
      PatientResponseDto,
      AssignStudentsToPatientDto
    >,
    res: Response<PatientResponseDto>,
  ): Promise<void> => {
    const patientId = Number(req.params.id);
    const updated = await this.service.addStudents(
      patientId,
      req.body.studentIds,
    );
    res
      .status(200)
      .json(toPatientResponseDto(updated, { includeStudents: true }));
  };

  removeStudents = async (
    req: Request<
      { id: string },
      PatientResponseDto,
      AssignStudentsToPatientDto
    >,
    res: Response<PatientResponseDto>,
  ): Promise<void> => {
    const patientId = Number(req.params.id);
    const updated = await this.service.removeStudents(
      patientId,
      req.body.studentIds,
    );
    res
      .status(200)
      .json(toPatientResponseDto(updated, { includeStudents: true }));
  };

  assignCommission = async (
    req: Request<
      { id: string },
      PatientResponseDto,
      AssignCommissionToPatientDto
    >,
    res: Response<PatientResponseDto>,
  ): Promise<void> => {
    const patientId = Number(req.params.id);
    const updated = await this.service.assignCommission(
      patientId,
      req.body.commissionId,
    );
    res.status(200).json(toPatientResponseDto(updated));
  };

  findPrograms = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    const programs = await this.service.findPrograms(Number(req.params.id));
    res
      .status(200)
      .json(programs.map((program) => toProgramResponseDto(program as never)));
  };
}
