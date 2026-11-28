import { Router } from "express";
import { ProgramController } from "../controllers/program.controller.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import {
  createProgramSchema,
  updateProgramSchema,
  updateProgramStatusSchema,
} from "../schemas/program.schema.js";
import { ProgramRepository } from "../repository/program.repository.js";
import { StudentRepository } from "../repository/stuents.repository.js";
import { ExerciseRepository } from "../repository/exercises.repository.js";
import { ProgramService } from "../services/program.service.js";

const repository = new ProgramRepository();
const studentRepository = new StudentRepository();
const exerciseRepository = new ExerciseRepository();
const service = new ProgramService(
  repository,
  studentRepository,
  exerciseRepository,
);
const controller = new ProgramController(service);
const router = Router();

router
  .get("/", controller.findAll)
  .get("/:id", validateIdParam, controller.findById)
  .post("/", schemaValidator(createProgramSchema), controller.create)
  .patch(
    "/:id",
    validateIdParam,
    schemaValidator(updateProgramSchema),
    controller.update,
  )
  .patch(
    "/:id/status",
    validateIdParam,
    schemaValidator(updateProgramStatusSchema),
    controller.updateStatus,
  )
  .delete("/:id", validateIdParam, controller.delete);

export default router;
