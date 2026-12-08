import { Router } from "express";
import { ProgramController } from "../controllers/program.controller.js";
import { authenticate } from "../lib/authGuard.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import {
  assignPatientSchema,
  createProgramSchema,
  updateProgramSchema,
  updateProgramStatusSchema,
  removePatientSchema
} from "../schemas/program.schema.js";

import {createClinicalCommentSchema} from "../schemas/clinicalCommentSchema.js"

import { ProgramRepository } from "../repository/program.repository.js";
import { ExerciseRepository } from "../repository/exercises.repository.js";
import { ProgramService } from "../services/program.service.js";

const repository = new ProgramRepository();
const exerciseRepository = new ExerciseRepository();
const service = new ProgramService(repository, exerciseRepository);
const controller = new ProgramController(service);
const router = Router();

router.use(authenticate);

const estudianteOnly = requireRole("estudiante");
const statusAllowed = requireRole("admin", "docente", "estudiante");
const deleteAllowed = requireRole("admin", "estudiante");


const commentAllowed = requireRole("paciente", "estudiante");
const readCommentsAllowed = requireRole("paciente", "estudiante", "docente", "admin");
const readFeedbackAllowed = requireRole("estudiante", "docente", "admin");

router
  .get("/", controller.findAll)
  .get("/:id", validateIdParam, controller.findById)
  .post(
    "/",
    estudianteOnly,
    schemaValidator(createProgramSchema),
    controller.create,
  )
  .patch(
    "/:id",
    estudianteOnly,
    validateIdParam,
    schemaValidator(updateProgramSchema),
    controller.update,
  )
  .patch(
    "/:id/status",
    statusAllowed,
    validateIdParam,
    schemaValidator(updateProgramStatusSchema),
    controller.updateStatus,
  )
  .post(
    "/:id/assign",
    estudianteOnly,
    validateIdParam,
    schemaValidator(assignPatientSchema),
    controller.assignPatient,
  )
  .delete("/:id/unassignPatient",
    estudianteOnly,
    validateIdParam,
    schemaValidator(removePatientSchema),
    controller.unassignPatient,)
  .post(
    "/:id/comments",
    commentAllowed,
    validateIdParam,
    schemaValidator(createClinicalCommentSchema),
    controller.addClinicalComment,
  )
  .get(
    "/:id/comments",
    readCommentsAllowed,
    validateIdParam,
    controller.getClinicalComments,
  )
  .get(
    "/:id/feedback",
    readFeedbackAllowed,
    validateIdParam,
    controller.getAcademicFeedback,
  )
  .delete("/:id", deleteAllowed, validateIdParam, controller.delete);

export default router;
