import type { Request, Response } from "express";
import { ProgramService } from "../services/program.service.js";
import { toProgramResponseDto } from "../dtos/program-response.dto.js";
import {
  listProgramsQuerySchema,
  type CreateProgramDto,
  type UpdateProgramDto,
  type UpdateProgramStatusDto,
} from "../schemas/program.schema.js";
import { parseListQuery } from "../middlewares/validate.js";
import type { PaginatedResponse } from "../utils/pagination.js";

export class ProgramController {
  constructor(private readonly service: ProgramService) {}

  findAll = async (
    req: Request,
    res: Response<PaginatedResponse<any>>,
  ): Promise<void> => {
    const query = parseListQuery(listProgramsQuerySchema, req.query);
    const result = await this.service.findAll(query);
    res.status(200).json({
      data: result.data.map(toProgramResponseDto),
      meta: result.meta,
    });
  };

  findById = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    const program = await this.service.findById(Number(req.params.id));
    res.status(200).json(toProgramResponseDto(program));
  };

  create = async (
    req: Request<{}, {}, CreateProgramDto>,
    res: Response,
  ): Promise<void> => {
    const created = await this.service.create(req.body);
    res.status(201).json(toProgramResponseDto(created));
  };

  update = async (
    req: Request<{ id: string }, {}, UpdateProgramDto>,
    res: Response,
  ): Promise<void> => {
    const updated = await this.service.update(Number(req.params.id), req.body);
    res.status(200).json(toProgramResponseDto(updated));
  };

  updateStatus = async (
    req: Request<{ id: string }, {}, UpdateProgramStatusDto>,
    res: Response,
  ): Promise<void> => {
    const programId = Number(req.params.id);

    const updated = await this.service.updateStatus(programId, req.body);

    res.status(200).json(toProgramResponseDto(updated));
  };

  delete = async (
    req: Request<{ id: string }>,
    res: Response,
  ): Promise<void> => {
    await this.service.delete(Number(req.params.id));
    res.status(204).end();
  };
}
