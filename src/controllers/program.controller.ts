import type { Request, Response } from "express";

import { ProgramService, type ProgramActor } from "../services/program.service.js";
import {
  toProgramResponseDto,
  type ProgramResponseDto,
} from "../dtos/program-response.dto.js";

import {
  toClinicalCommentResponseDto,
  type ClinicalCommentResponseDto,
} from "../dtos/clinicalComment-response.dto.js";


import {
  listProgramsQuerySchema,
  type AssignPatientDto,
  type UnassinggnPatientDto,
  type CreateProgramDto,
  type UpdateProgramDto,
  type UpdateProgramStatusDto,
} from "../schemas/program.schema.js";

import { CreateClinicalCommentDto } from "../schemas/clinicalCommentSchema.js"
import { parseListQuery } from "../middlewares/validate.js";
import type { PaginatedResponse } from "../utils/pagination.js";
import { AppError } from "../utils/AppError.js";

export class ProgramController {
  constructor(private readonly service: ProgramService) { }

  findAll = async (
    req: Request,
    res: Response<PaginatedResponse<ProgramResponseDto>>,
  ): Promise<void> => {
    const query = parseListQuery(listProgramsQuerySchema, req.query);
    const result = await this.service.findAll(query, this.actor(req));
    res.status(200).json({
      data: result.data.map(toProgramResponseDto),
      meta: result.meta,
    });
  };

  findById = async (
    req: Request<{ id: string }>,
    res: Response<ProgramResponseDto>,
  ): Promise<void> => {
    const program = await this.service.findById(Number(req.params.id));
    res.status(200).json(toProgramResponseDto(program));
  };

  create = async (
    req: Request<{}, {}, CreateProgramDto>,
    res: Response<ProgramResponseDto>,
  ): Promise<void> => {
    const created = await this.service.create(req.body, this.actor(req));
    res.status(201).json(toProgramResponseDto(created));
  };

  update = async (
    req: Request<{ id: string }, {}, UpdateProgramDto>,
    res: Response<ProgramResponseDto>,
  ): Promise<void> => {
    const updated = await this.service.update(
      Number(req.params.id),
      req.body,
      this.actor(req),
    );
    res.status(200).json(toProgramResponseDto(updated));
  };

  updateStatus = async (
    req: Request<{ id: string }, {}, UpdateProgramStatusDto>,
    res: Response<ProgramResponseDto>,
  ): Promise<void> => {
    const updated = await this.service.updateStatus(
      Number(req.params.id),
      req.body.status,
      this.actor(req),
      req.body.comment,
    );
    res.status(200).json(toProgramResponseDto(updated));
  };

  assignPatient = async (
    req: Request<{ id: string }, {}, AssignPatientDto>,
    res: Response<ProgramResponseDto>,
  ): Promise<void> => {
    const updated = await this.service.assignPatient(
      Number(req.params.id),
      req.body.patientId,
      this.actor(req),
    );
    res.status(200).json(toProgramResponseDto(updated));
  };

  unassignPatient = async (
    req: Request<{ id: string }, {}, UnassinggnPatientDto>,
    res: Response<ProgramResponseDto>,
  ): Promise<void> => {
    const updated = await this.service.unassignPatient(
      Number(req.params.id),
      req.body.patientId,
      this.actor(req),
    );
    res.status(200).json(toProgramResponseDto(updated));
  };

  delete = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    await this.service.delete(Number(req.params.id), this.actor(req));
    res.status(204).end();
  };

  private actor(req: Request): ProgramActor {
    if (!req.user) {
      throw new AppError(401, "UNAUTHORIZED", "Se requiere un token de acceso");
    }
    return { id: req.user.id, role: req.user.role };
  }


  addClinicalComment = async (
    req: Request<{ id: string }, {}, CreateClinicalCommentDto>,
    res: Response,
  ): Promise<void> => {
    const comment = await this.service.addClinicalComment(
      Number(req.params.id),
      req.body.message,
      this.actor(req),
    );
    res.status(201).json({ data: toClinicalCommentResponseDto(comment) });
  };


  getClinicalComments = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    const comments = await this.service.getClinicalComments(
      Number(req.params.id),
      this.actor(req),
    );
    res.status(200).json({ data: comments.map(toClinicalCommentResponseDto) });
  };


  getAcademicFeedback = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    const feedback = await this.service.getAcademicFeedback(
      Number(req.params.id),
      this.actor(req),
    );
    res.status(200).json({ data: feedback });
  };
}
